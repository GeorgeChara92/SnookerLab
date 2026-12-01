import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useShallow } from "zustand/react/shallow";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useAuthStore } from "../../store";
import { useCommunityStore } from "../../store/communityStore";
import { useCoachStore } from "../../store/coachStore";
import { useUiModeStore } from "../../store/uiModeStore";
import { CommunityAvatar } from "../community/CommunityAvatar";
import { nameOf, type PublicProfile } from "../../features/community/types";
import { clientsOf } from "../../features/coach/types";
import { groupMembers } from "../../features/coach/groups";
import { RADIUS, SPACING } from "../../constants";

/**
 * Adding people who are on Snookered to a league or tournament with a tap: a coach's clients, a
 * whole coaching group at once, and friends. People added this way can follow the competition in
 * their own app. In coach view, clients and groups come first.
 */
export const QuickAddPlayers = ({
  chosenIds,
  onToggle,
  onAddMany,
}: {
  /** The user ids already in. */
  chosenIds: string[];
  onToggle: (profile: PublicProfile) => void;
  onAddMany: (profiles: PublicProfile[]) => void;
}) => {
  const { colors } = useAppTheme();
  const me = useAuthStore((state) => state.user?.id ?? null);
  const coachView = useUiModeStore((state) => state.viewMode === "coach");
  const { friendships, profiles, ensureProfiles } = useCommunityStore(
    useShallow((state) => ({ friendships: state.friendships, profiles: state.profiles, ensureProfiles: state.ensureProfiles }))
  );
  const { bookingsAsCoach, groups } = useCoachStore(
    useShallow((state) => ({ bookingsAsCoach: state.bookingsAsCoach, groups: state.myCoachGroups }))
  );
  const [loadingGroup, setLoadingGroup] = useState<string | null>(null);

  const clientIds = useMemo(
    () =>
      clientsOf(bookingsAsCoach)
        .map((client) => client.playerId)
        .filter((id): id is string => Boolean(id) && id !== me),
    [bookingsAsCoach, me]
  );
  useEffect(() => {
    if (clientIds.length) void ensureProfiles(clientIds);
  }, [clientIds, ensureProfiles]);

  const byName = (list: PublicProfile[]) => [...list].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const clients = useMemo(
    () => byName(clientIds.map((id) => profiles[id]).filter((profile): profile is PublicProfile => Boolean(profile))),
    [clientIds, profiles]
  );
  const friends = useMemo(
    () =>
      byName(
        friendships
          .filter((item) => item.status === "accepted")
          .map((item) => profiles[item.requester === me ? item.addressee : item.requester])
          .filter((profile): profile is PublicProfile => Boolean(profile) && !clientIds.includes(profile!.id))
      ),
    [clientIds, friendships, me, profiles]
  );

  const addGroup = async (groupId: string) => {
    setLoadingGroup(groupId);
    try {
      const ids = (await groupMembers(groupId)).map((member) => member.playerId).filter((id) => id !== me);
      await ensureProfiles(ids);
      const all = useCommunityStore.getState().profiles;
      onAddMany(ids.map((id) => all[id]).filter((profile): profile is PublicProfile => Boolean(profile)));
    } finally {
      setLoadingGroup(null);
    }
  };

  const person = (profile: PublicProfile) => {
    const selected = chosenIds.includes(profile.id);
    return (
      <Pressable
        key={profile.id}
        onPress={() => onToggle(profile)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={nameOf(profile)}
        style={[
          styles.chip,
          { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary + "14" : colors.surface },
        ]}
      >
        <CommunityAvatar profile={profile} size={28} />
        <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
          {nameOf(profile)}
        </Text>
        {selected ? <MaterialCommunityIcons name="check" size={16} color={colors.primary} /> : null}
      </Pressable>
    );
  };

  const row = (title: string, children: React.ReactNode) => (
    <View key={title} style={styles.section}>
      <Text style={[styles.title, { color: colors.textMuted }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {children}
      </ScrollView>
    </View>
  );

  const coaching = [
    groups.length
      ? row(
          "Your groups · adds everyone",
          groups.map((group) => (
            <Pressable
              key={group.id}
              onPress={() => void addGroup(group.id)}
              disabled={loadingGroup !== null}
              accessibilityRole="button"
              accessibilityLabel={`Add everyone in ${group.name}`}
              style={[styles.chip, styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}
            >
              {loadingGroup === group.id ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <MaterialCommunityIcons name="account-multiple-plus-outline" size={20} color={colors.primary} />
              )}
              <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
                {group.name}
              </Text>
            </Pressable>
          ))
        )
      : null,
    clients.length ? row("Your clients", clients.map(person)) : null,
  ];
  const social = friends.length ? row("Friends", friends.map(person)) : null;

  if (!clients.length && !groups.length && !friends.length) return null;

  return (
    <View style={styles.wrap}>
      {coachView ? (
        <>
          {coaching}
          {social}
        </>
      ) : (
        <>
          {social}
          {coaching}
        </>
      )}
      <Text style={[styles.note, { color: colors.textMuted }]}>
        People added from here can follow it in their own app, and hear when their results go in.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },
  section: { gap: 6 },
  title: { fontSize: 12, fontWeight: "800", letterSpacing: 0.4 },
  row: { gap: SPACING.sm, paddingVertical: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 200,
    minHeight: 40,
    paddingLeft: 6,
    paddingRight: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
  },
  group: { paddingLeft: SPACING.sm, borderStyle: "dashed" },
  chipText: { flexShrink: 1, fontSize: 14, fontWeight: "700" },
  note: { fontSize: 12, lineHeight: 17 },
});
