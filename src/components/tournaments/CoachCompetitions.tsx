import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../hooks/useAppTheme";
import { isFollowed, useAuthStore, useTournamentsStore } from "../../store";
import { leagueTitle } from "../../features/tournaments/league";
import { HIT_TARGET, RADIUS, SPACING } from "../../constants";

/**
 * A coach's leagues and tournaments, on the Groups tab: group coaching often ends in a club league or
 * a knockout for the squad. Clients and whole groups can be added with a tap, and can then follow it
 * in their own app.
 */
export const CoachCompetitions = () => {
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme();
  const me = useAuthStore((state) => state.user?.id ?? null);
  const tournaments = useTournamentsStore((state) => state.tournaments);
  const own = tournaments.filter((item) => !isFollowed(item, me));

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: colors.text }]}>Leagues and tournaments</Text>
      <Text style={[styles.help, { color: colors.textMuted }]}>
        Run one for your clients. Add them, or a whole group, with a tap, and they can follow the table and results in
        their own app.
      </Text>

      {own.map((item) => {
        const done = item.fixtures.filter((fixture) => fixture.status === "completed").length;
        const league = item.tournament_type === "league";
        return (
          <Pressable
            key={item.id}
            onPress={() => navigation.navigate(league ? "LeagueDetail" : "TournamentDetail", { tournamentId: item.id })}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
            ]}
          >
            <MaterialCommunityIcons name={league ? "table-large" : "tournament"} size={22} color={colors.primary} />
            <View style={styles.rowText}>
              <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
                {league ? leagueTitle(item.name, item.season) : item.name}
              </Text>
              <Text style={[styles.rowMeta, { color: colors.textMuted }]} numberOfLines={1}>
                {league ? "League" : "Knockout"} · {item.participants.filter((name) => !/^BYE\b/i.test(name)).length} players ·{" "}
                {done} of {item.fixtures.length} played
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
          </Pressable>
        );
      })}

      <View style={styles.actions}>
        {(
          [
            { label: "New league", icon: "table-large", route: "NewLeague" },
            { label: "New tournament", icon: "tournament", route: "NewTournament" },
          ] as const
        ).map((action) => (
          <Pressable
            key={action.route}
            onPress={() => navigation.navigate(action.route)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.action, { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
          >
            <MaterialCommunityIcons name={action.icon} size={20} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm, marginTop: SPACING.xl },
  title: { fontSize: 18, fontWeight: "800" },
  help: { fontSize: 13, lineHeight: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: HIT_TARGET + 16,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
  },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowName: { fontSize: 15, fontWeight: "800" },
  rowMeta: { fontSize: 13 },
  actions: { flexDirection: "row", gap: SPACING.sm },
  action: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: HIT_TARGET + 4,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm,
  },
  actionText: { flexShrink: 1, fontSize: 15, fontWeight: "700" },
});
