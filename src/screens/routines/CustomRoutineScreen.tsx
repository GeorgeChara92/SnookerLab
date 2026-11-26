import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type NavigationProp, type RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PracticeStackParamList } from "../../types";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useDialog } from "../../components/ui/DialogProvider";
import { useCustomRoutinesStore } from "../../store";
import { TableDiagram } from "../../components/scanSnooker/TableDiagram";
import { openSendToChat } from "../../navigation/navigationRef";
import { summarise } from "../../features/scanSnooker/position";
import { arSupport } from "../../../modules/snooker-ar";
import { toRoutine } from "../../features/customRoutines/customRoutine";
import { RoutineProgressCard } from "../../components/routines/RoutineProgressCard";
import { RoutineLeaderboardCard } from "../../components/community/RoutineLeaderboardCard";
import { ShareRoutineSheet } from "../../components/community/ShareRoutineSheet";
import { leaderboardKeyFor } from "../../features/customRoutines/customRoutine";
import { authorsOfShared } from "../../features/community/sharedRoutines";
import { nameOf, type PublicProfile } from "../../features/community/types";
import { CommunityAvatar } from "../../components/community/CommunityAvatar";
import { HIT_TARGET, RADIUS, SPACING } from "../../constants";

/** One of the player's own routines: the table to set up, what it is, and a score to record. */
export const CustomRoutineScreen = () => {
  const navigation = useNavigation<NavigationProp<PracticeStackParamList>>();
  const route = useRoute<RouteProp<PracticeStackParamList, "CustomRoutine">>();
  const routine = useCustomRoutinesStore((state) => state.getById(route.params.routineId));
  const remove = useCustomRoutinesStore((state) => state.remove);
  const { colors } = useAppTheme();
  const dialog = useDialog();
  const insets = useSafeAreaInsets();
  const asRoutine = useMemo(() => (routine ? toRoutine(routine) : null), [routine]);
  const [sharing, setSharing] = useState(false);
  const [author, setAuthor] = useState<PublicProfile | null>(null);

  // A routine saved from the community shows who made it, linking to their profile.
  useEffect(() => {
    const source = routine?.sourceSharedId;
    if (!source) return;
    let cancelled = false;
    void authorsOfShared([source]).then((found) => {
      if (!cancelled) setAuthor(found[source] ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [routine?.sourceSharedId]);

  useEffect(() => {
    navigation.setOptions({ title: routine?.name ?? "Routine" });
  }, [navigation, routine?.name]);

  if (!routine) {
    return (
      <View style={[styles.missing, { backgroundColor: colors.background }]}>
        <Text style={[styles.missingText, { color: colors.textMuted }]}>This routine has been deleted.</Text>
      </View>
    );
  }

  const confirmDelete = () =>
    dialog.confirm({
      title: routine.sourceSharedId ? `Remove ${routine.name} from Saved?` : `Delete ${routine.name}?`,
      message: routine.sourceSharedId
        ? "Your copy goes from all your devices. The original stays in the community library, and your scores are kept."
        : "It goes from all your devices. Scores you have recorded for it are kept.",
      icon: "delete-outline",
      tone: "danger",
      confirmLabel: "Delete routine",
      cancelLabel: "Keep it",
      onConfirm: () => {
        remove(routine.id);
        navigation.goBack();
      },
    });

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
    >
      <View style={styles.diagramWrap}>
        <TableDiagram balls={routine.balls} readOnly landscape />
      </View>

      {routine.sourceSharedId ? (
        <Pressable
          onPress={() =>
            author
              ? (navigation as any).navigate("Community", { screen: "PlayerProfile", params: { userId: author.id }, initial: false })
              : (navigation as any).navigate("Community", {
                  screen: "SharedRoutine",
                  params: { id: routine.sourceSharedId },
                  initial: false,
                })
          }
          accessibilityRole="button"
          accessibilityLabel={author ? `From ${nameOf(author)}. Open their profile` : "From the community"}
          style={({ pressed }) => [
            styles.author,
            { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
          ]}
        >
          {author ? <CommunityAvatar profile={author} size={36} /> : null}
          <View style={styles.authorText}>
            <Text style={[styles.authorKicker, { color: colors.textMuted }]}>SAVED FROM</Text>
            <Text style={[styles.authorName, { color: colors.primary }]} numberOfLines={1}>
              {author ? (author.handle ? `@${author.handle}` : nameOf(author)) : "The community"}
            </Text>
          </View>
          <Text style={[styles.authorMore, { color: colors.textMuted }]}>{author ? "Their routines" : "View"}</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}

      <View style={styles.metaRow}>
        <View style={[styles.chip, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[styles.chipText, { color: colors.text }]}>{summarise(routine.balls)}</Text>
        </View>
        <View style={[styles.chip, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[styles.chipText, { color: colors.text }]}>
            {routine.maxScore ? `Max score ${routine.maxScore}` : "Counts attempts"}
          </Text>
        </View>
      </View>

      {routine.description ? (
        <Text style={[styles.description, { color: colors.text }]}>{routine.description}</Text>
      ) : null}

      {asRoutine ? <RoutineProgressCard routine={asRoutine} /> : null}

      {leaderboardKeyFor(routine) ? (
        <RoutineLeaderboardCard
          routineKey={leaderboardKeyFor(routine)!}
          onSeeAll={() =>
            navigation.navigate("RoutineLeaderboard", { routineKey: leaderboardKeyFor(routine)!, name: routine.name })
          }
          onOpenPlayer={(userId) =>
            (navigation as any).navigate("Community", { screen: "PlayerProfile", params: { userId }, initial: false })
          }
        />
      ) : null}

      {arSupport().available ? (
        <Pressable
          onPress={() => navigation.navigate("RoutineAR", { routineId: routine.id })}
          accessibilityRole="button"
          accessibilityLabel="Set up the routine on the table with the camera"
          style={({ pressed }) => [
            styles.primary,
            {
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons name="camera-outline" size={20} color={colors.primary} />
          <Text style={[styles.primaryText, { color: colors.primary }]}>Set up with the camera</Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={() => navigation.navigate("RecordRoutineScore", { routineId: routine.id })}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primary, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
      >
        <MaterialCommunityIcons name="plus-circle-outline" size={20} color={colors.onPrimary} />
        <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Record score</Text>
      </Pressable>

      {!routine.sourceSharedId ? (
        <Pressable
          onPress={() => setSharing(true)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primary,
            {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={routine.sharedId ? "qrcode" : "account-group-outline"}
            size={20}
            color={colors.text}
          />
          <Text style={[styles.primaryText, { color: colors.text }]}>
            {routine.sharedId ? "Shared · link and QR code" : "Share to community"}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={() =>
          openSendToChat(
            {
              kind: "routine",
              name: routine.name,
              subtitle: routine.maxScore ? `Max score ${routine.maxScore}` : summarise(routine.balls),
              sharedId: routine.sharedId ?? routine.sourceSharedId ?? null,
            },
            routine.id
          )
        }
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.primary,
          { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <MaterialCommunityIcons name="send-outline" size={20} color={colors.text} />
        <Text style={[styles.primaryText, { color: colors.text }]}>Send in a chat</Text>
      </Pressable>

      <ShareRoutineSheet
        visible={sharing}
        onClose={() => setSharing(false)}
        own={routine}
        name={routine.name}
        onOpenCommunity={() => (navigation as any).navigate("Community")}
      />

      <View style={styles.row}>
        <Pressable
          onPress={() => navigation.navigate("CustomRoutineBuilder", { routineId: routine.id })}
          accessibilityRole="button"
          style={[styles.secondary, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.text} />
          <Text style={[styles.secondaryText, { color: colors.text }]}>Edit</Text>
        </Pressable>
        <Pressable
          onPress={confirmDelete}
          accessibilityRole="button"
          style={[styles.secondary, { borderColor: colors.danger, backgroundColor: colors.surface }]}
        >
          <MaterialCommunityIcons name="delete-outline" size={18} color={colors.danger} />
          <Text style={[styles.secondaryText, { color: colors.danger }]}>Delete</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, gap: SPACING.md },
  diagramWrap: {
    overflow: "hidden",
    borderRadius: RADIUS.md,
    backgroundColor: "#0F4A33",
    // Matches the table-plus-rail aspect ratio (table.ts's 3569x1778mm + rail) so the landscape
    // diagram fills the box edge to edge instead of leaving it letterboxed.
    aspectRatio: 1.9,
  },
  missing: { flex: 1, alignItems: "center", justifyContent: "center", padding: SPACING.xl },
  missingText: { fontSize: 15 },
  author: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    minHeight: HIT_TARGET + 12,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  authorText: { flex: 1, minWidth: 0 },
  authorKicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  authorName: { fontSize: 16, fontWeight: "800" },
  authorMore: { fontSize: 13, fontWeight: "700" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm, justifyContent: "center" },
  chip: { borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: "700" },
  description: { fontSize: 15, lineHeight: 22 },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    minHeight: HIT_TARGET + 6,
    borderRadius: RADIUS.md,
  },
  primaryText: { fontSize: 16, fontWeight: "800" },
  row: { flexDirection: "row", gap: SPACING.sm },
  secondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: HIT_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  secondaryText: { fontSize: 15, fontWeight: "700" },
});
