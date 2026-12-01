import React, { useMemo, useState } from "react";
import { LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, UIManager, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, type NavigationProp } from "@react-navigation/native";
import { SyncBanner } from "../../components/ui/SyncBanner";
import { SwipeToDelete } from "../../components/ui/SwipeToDelete";
import { useDialog } from "../../components/ui/DialogProvider";
import { DayHeader, FormStrip, MatchRow, SectionHeader } from "../../components/matches/MatchRows";
import { LinkRequests } from "../../components/matches/LinkRequests";
import { TierPaywallModal } from "../../components/subscription";
import { isFollowed, useAuthStore, useMatchesStore, useTournamentsStore } from "../../store";
import { useOrganisers } from "../../hooks/useOrganisers";
import { nameOf } from "../../features/community/types";
import type { MatchesStackParamList, Tournament } from "../../types";
import { computeLeagueStandings } from "../../features/tournaments/leagueStandings";
import { leagueTitle } from "../../features/tournaments/league";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useSubscriptionAccess } from "../../hooks/useSubscriptionAccess";
import { FONTS, HIT_TARGET, RADIUS, SPACING } from "../../constants";
import { BoardPanel, ScoreStrip } from "../../components/scoreboard/Scoreboard";
import {
  byNewest,
  groupByOpponent,
  initialsOf,
  relativeDate,
  summariseMatches,
  groupByDay,
} from "../../features/matches/matchSummary";

import { useShallow } from "zustand/react/shallow";
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** How many of each list show before "Show all". Enough to be useful, few enough to scroll past. */
const PREVIEW = { matches: 3, tournaments: 3, opponents: 4 };

/** A win rate over two matches is noise, so the headline number waits for a few results. */
const MIN_FOR_WIN_RATE = 3;

const tournamentProgress = (tournament: Tournament) => {
  const total = tournament.fixtures.length;
  const done = tournament.fixtures.filter((fixture) => fixture.status === "completed").length;
  return { done, total };
};

const tournamentChampion = (tournament: Tournament): string | null => {
  if (tournament.status !== "completed") return null;
  if (tournament.tournament_type === "knockout") {
    const finalRound = Math.max(...tournament.fixtures.map((fixture) => fixture.round_number), 1);
    return tournament.fixtures.find((fixture) => fixture.round_number === finalRound)?.winner ?? null;
  }
  return computeLeagueStandings(tournament.participants, tournament.fixtures, tournament.scoring, tournament.points)[0]?.name ?? null;
};

export const MatchesListScreen = () => {
  const navigation = useNavigation<NavigationProp<MatchesStackParamList>>();
  const me = useAuthStore((state) => state.user?.id ?? null);
  const { matches, deleteMatch } = useMatchesStore(useShallow((state) => ({ matches: state.matches, deleteMatch: state.deleteMatch })));
  const { tournaments, deleteTournament } = useTournamentsStore(
    useShallow((state) => ({ tournaments: state.tournaments, deleteTournament: state.deleteTournament }))
  );
  const profiles = useOrganisers(tournaments);
  const { colors } = useAppTheme();
  const dialog = useDialog();
  const subscription = useSubscriptionAccess();
  const [paywallFeature, setPaywallFeature] = useState<string | null>(null);
  const [expanded, setExpanded] = useState({
    matches: false,
    tournaments: false,
    opponents: false,
  });

  const sortedMatches = useMemo(() => [...matches].sort(byNewest), [matches]);
  const record = useMemo(() => summariseMatches(matches), [matches]);
  const opponents = useMemo(() => groupByOpponent(matches), [matches]);
  const firstPlayed = sortedMatches.length
    ? new Date(sortedMatches[sortedMatches.length - 1].date)
        .toLocaleDateString("en-GB", { month: "short", year: "numeric" })
        .toUpperCase()
    : null;

  // Unfinished tournaments first, newest first within each.
  const sortedTournaments = useMemo(
    () =>
      [...tournaments].sort((a, b) => {
        if (a.status !== b.status) return a.status === "completed" ? 1 : -1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }),
    [tournaments]
  );

  const toggle = (key: keyof typeof expanded) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const removeSmoothly = (work: () => Promise<unknown>, what: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    work().catch(() =>
      dialog.alert({
        title: `Could not delete ${what}`,
        message: "Check your connection and try again.",
        tone: "danger",
        icon: "wifi-off",
      })
    );
  };

  const confirmDeleteMatch = (match: (typeof matches)[number]) =>
    dialog.confirm({
      tone: "danger",
      icon: "trash-can-outline",
      title: `Delete the match against ${match.opponent_name}?`,
      message: "Its frames and breaks go too, and this cannot be undone.",
      confirmLabel: "Delete match",
      cancelLabel: "Keep it",
      onConfirm: () => removeSmoothly(() => deleteMatch(match.id), "the match"),
    });

  const confirmDeleteOpponent = (name: string) => {
    const theirs = matches.filter((match) => match.opponent_name.trim() === name.trim());
    const count = theirs.length;
    dialog.confirm({
      tone: "danger",
      icon: "account-remove-outline",
      title: `Delete ${name}?`,
      message: `This deletes ${count === 1 ? "your 1 match" : `all ${count} matches`} against ${name}, with their frames and breaks. It cannot be undone.`,
      confirmLabel: count === 1 ? "Delete 1 match" : `Delete ${count} matches`,
      cancelLabel: "Keep them",
      onConfirm: () =>
        removeSmoothly(() => Promise.all(theirs.map((match) => deleteMatch(match.id))), `every match against ${name}`),
    });
  };

  const confirmDeleteTournament = (tournament: Tournament) =>
    dialog.confirm({
      tone: "danger",
      icon: "trash-can-outline",
      title: `Delete ${tournament.name}?`,
      message: "Its fixtures and results go too, and this cannot be undone.",
      confirmLabel: tournament.tournament_type === "knockout" ? "Delete knockout" : "Delete league",
      cancelLabel: "Keep it",
      onConfirm: () => removeSmoothly(() => deleteTournament(tournament.id), tournament.name),
    });

  const startMatch = () =>
    subscription.canCreateMatch ? navigation.navigate("NewMatch") : setPaywallFeature("Monthly Match Limit");
  const startTournament = () =>
    subscription.canCreateTournament
      ? navigation.navigate("NewTournament")
      : setPaywallFeature("Monthly Tournament Limit");
  // Leagues share the tournament allowance on each plan.
  const startLeague = () =>
    subscription.canCreateTournament ? navigation.navigate("NewLeague") : setPaywallFeature("Monthly Tournament Limit");

  // Only worth saying when there is a limit to run into.
  const limitNote = [
    subscription.remaining.matches !== null
      ? `${subscription.remaining.matches} ${subscription.remaining.matches === 1 ? "match" : "matches"}`
      : null,
    subscription.remaining.tournaments !== null
      ? `${subscription.remaining.tournaments} ${subscription.remaining.tournaments === 1 ? "tournament" : "tournaments"}`
      : null,
  ].filter(Boolean);

  // One line of insight, and only when there is enough history for it to mean something.
  const bestRival = opponents.find((opponent) => opponent.played >= 2 && opponent.framesWon > opponent.framesLost);
  const insight =
    record.played >= 5 && bestRival
      ? `Your best record is against ${bestRival.name}: ${bestRival.framesWon}–${bestRival.framesLost} in frames.`
      : null;

  const visibleMatches = expanded.matches ? sortedMatches : sortedMatches.slice(0, PREVIEW.matches);
  const visibleTournaments = expanded.tournaments ? sortedTournaments : sortedTournaments.slice(0, PREVIEW.tournaments);
  const visibleOpponents = expanded.opponents ? opponents : opponents.slice(0, PREVIEW.opponents);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <SyncBanner scope="matches" noun="score" />
      <LinkRequests />

      {/* ---------------------------------------------------------------- actions */}
      <View style={styles.actions}>
        <Pressable
          onPress={startMatch}
          accessibilityRole="button"
          accessibilityLabel={subscription.canCreateMatch ? "Start a new match" : "New match, locked on your plan"}
          style={({ pressed }) => [
            styles.primaryAction,
            {
              backgroundColor: subscription.canCreateMatch ? colors.primary : colors.surfaceMuted,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={subscription.canCreateMatch ? "plus" : "lock-outline"}
            size={20}
            color={subscription.canCreateMatch ? colors.onPrimary : colors.textMuted}
          />
          <Text
            style={[
              styles.primaryActionText,
              {
                color: subscription.canCreateMatch ? colors.onPrimary : colors.textMuted,
              },
            ]}
          >
            New match
          </Text>
        </Pressable>

      </View>
      <View style={styles.actions}>
        {(
          [
            { label: "New league", icon: "table-large", onPress: startLeague, a11y: "Set up a league" },
            { label: "New tournament", icon: "tournament", onPress: startTournament, a11y: "Set up a knockout tournament" },
          ] as const
        ).map((action) => (
          <Pressable
            key={action.label}
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={subscription.canCreateTournament ? action.a11y : `${action.label}, locked on your plan`}
            style={({ pressed }) => [
              styles.secondaryAction,
              {
                backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <MaterialCommunityIcons
              name={subscription.canCreateTournament ? action.icon : "lock-outline"}
              size={20}
              color={colors.text}
            />
            <Text
              style={[styles.secondaryActionText, { color: colors.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {limitNote.length ? (
        <Text style={[styles.limitNote, { color: colors.textMuted }]}>
          {limitNote.join(" and ")} left this month on {subscription.tierLabel}
        </Text>
      ) : null}

      {matches.length === 0 ? (
        /* ---------------------------------------------------------------- first run */
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
            <MaterialCommunityIcons name="scoreboard-outline" size={28} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No matches yet</Text>
          <Text style={[styles.emptyBody, { color: colors.textMuted }]}>
            Score one live, frame by frame, or enter a result after you have played. Your record and head-to-heads build
            from there.
          </Text>
        </View>
      ) : (
        /* ---------------------------------------------------------------- record */
        <BoardPanel
          kicker="CAREER"
          aside={
            record.played >= MIN_FOR_WIN_RATE
              ? `${record.winRate}% WON`
              : firstPlayed
                ? `SINCE ${firstPlayed}`
                : undefined
          }
          style={styles.career}
        >
          {/* Won and lost either side, matches played in the middle: read it as "2 (2) 0". */}
          <ScoreStrip
            size="hero"
            left={{
              name: "Won",
              score: record.wins,
              leading: record.wins >= record.losses && record.wins > 0,
            }}
            right={{
              name: "Lost",
              score: record.losses,
              leading: record.losses > record.wins,
            }}
            middle={`(${record.played})`}
            style={styles.careerStrip}
          />

          <View style={[styles.careerFoot, { borderTopColor: colors.boardRaised }]}>
            <View style={styles.footCell}>
              <Text style={[styles.footLabel, { color: colors.boardMuted }]}>FRAMES</Text>
              <Text style={[styles.footValue, { color: colors.boardText }]}>
                {record.framesWon}–{record.framesLost}
              </Text>
            </View>
            <View style={styles.footCell}>
              <Text style={[styles.footLabel, { color: colors.boardMuted }]}>DRAWN</Text>
              <Text style={[styles.footValue, { color: colors.boardText }]}>{record.draws}</Text>
            </View>
            <View style={[styles.footCell, styles.footForm]}>
              <Text style={[styles.footLabel, { color: colors.boardMuted }]}>FORM</Text>
              <FormStrip form={record.form} size={22} />
            </View>
          </View>

          {insight ? <Text style={[styles.insight, { color: colors.boardMuted }]}>{insight}</Text> : null}
        </BoardPanel>
      )}

      {/* ---------------------------------------------------------------- matches */}
      {sortedMatches.length ? (
        <>
          <SectionHeader
            title="Recent matches"
            actionLabel={
              sortedMatches.length > PREVIEW.matches
                ? expanded.matches
                  ? "Show fewer"
                  : `Show all ${sortedMatches.length}`
                : undefined
            }
            onAction={() => toggle("matches")}
          />
          {groupByDay(visibleMatches).map((day) => (
            <View key={day.key}>
              <DayHeader label={day.label} count={day.items.length} />
              {day.items.map((match) => {
                const row = (
                  <MatchRow
                    match={match}
                    showDate={false}
                    onPress={() => navigation.navigate("MatchDetail", { matchId: match.id })}
                  />
                );
                // A friend's match is theirs to delete; it can be taken off the record from its page.
                return match.linked_by ? (
                  <View key={match.id}>{row}</View>
                ) : (
                  <SwipeToDelete
                    key={match.id}
                    onDelete={() => confirmDeleteMatch(match)}
                    deleteLabel={`Delete the match against ${match.opponent_name}`}
                    radius={RADIUS.sm}
                    gapBelow={SPACING.md}
                  >
                    {row}
                  </SwipeToDelete>
                );
              })}
            </View>
          ))}
        </>
      ) : null}

      {/* ---------------------------------------------------------------- tournaments */}
      {sortedTournaments.length ? (
        <>
          <SectionHeader
            title="Leagues and tournaments"
            actionLabel={
              sortedTournaments.length > PREVIEW.tournaments
                ? expanded.tournaments
                  ? "Show fewer"
                  : `Show all ${sortedTournaments.length}`
                : undefined
            }
            onAction={() => toggle("tournaments")}
          />
          {visibleTournaments.map((tournament) => {
            const { done, total } = tournamentProgress(tournament);
            const complete = tournament.status === "completed";
            const champion = tournamentChampion(tournament);
            const progress = total ? done / total : 0;

            // One someone else runs, with the player in it: theirs to follow, not to delete.
            const followed = isFollowed(tournament, me);
            const organiser = followed && tournament.owner_id ? profiles[tournament.owner_id] : undefined;
            const card = (
                <Pressable
                  onPress={() =>
                    tournament.tournament_type === "league"
                      ? navigation.navigate("LeagueDetail", { tournamentId: tournament.id })
                      : navigation.navigate("TournamentDetail", { tournamentId: tournament.id })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${tournament.name}, ${tournament.tournament_type}, ${done} of ${total} played`}
                  style={({ pressed }) => [
                    styles.tournamentRow,
                    {
                      backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.tournamentIcon,
                      {
                        backgroundColor: complete ? colors.accentWash : colors.surfaceMuted,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={
                        complete ? "trophy" : tournament.tournament_type === "knockout" ? "tournament" : "table-large"
                      }
                      size={20}
                      color={complete ? colors.accent : colors.primary}
                    />
                  </View>

                  <View style={styles.tournamentBody}>
                    <View style={styles.tournamentTitleRow}>
                      <Text style={[styles.tournamentName, { color: colors.text }]} numberOfLines={1}>
                        {tournament.tournament_type === "league"
                          ? leagueTitle(tournament.name, tournament.season)
                          : tournament.name}
                      </Text>
                      <Text style={[styles.tournamentDate, { color: colors.textMuted }]}>
                        {relativeDate(tournament.created_at)}
                      </Text>
                    </View>
                    <Text style={[styles.tournamentMeta, { color: colors.textMuted }]} numberOfLines={1}>
                      {followed
                        ? `Run by ${organiser ? nameOf(organiser) : "another player"} · `
                        : `${tournament.tournament_type === "knockout" ? "Knockout" : "League"} · `}
                      {tournament.participants.filter((name) => !/^BYE\b/i.test(name)).length} players ·{" "}
                      {complete ? (champion ? `Won by ${champion}` : "Complete") : `${done} of ${total} played`}
                    </Text>
                    {!complete ? (
                      <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              backgroundColor: colors.primary,
                              width: `${Math.round(progress * 100)}%`,
                            },
                          ]}
                        />
                      </View>
                    ) : null}
                  </View>

                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} />
                </Pressable>
            );

            return followed ? (
              <View key={tournament.id}>{card}</View>
            ) : (
              <SwipeToDelete
                key={tournament.id}
                onDelete={() => confirmDeleteTournament(tournament)}
                deleteLabel={`Delete ${tournament.name}`}
                gapBelow={SPACING.sm}
              >
                {card}
              </SwipeToDelete>
            );
          })}
        </>
      ) : null}

      {/* ---------------------------------------------------------------- opponents */}
      {opponents.length ? (
        <>
          <SectionHeader
            title="Opponents"
            actionLabel={
              opponents.length > PREVIEW.opponents
                ? expanded.opponents
                  ? "Show fewer"
                  : `Show all ${opponents.length}`
                : undefined
            }
            onAction={() => toggle("opponents")}
          />
          {visibleOpponents.map((opponent) => {
            const diff = opponent.framesWon - opponent.framesLost;
            return (
              <SwipeToDelete
                key={opponent.name}
                onDelete={() => confirmDeleteOpponent(opponent.name)}
                deleteLabel={`Delete every match against ${opponent.name}`}
                gapBelow={SPACING.sm}
              >
                <Pressable
                  onPress={() =>
                    navigation.navigate("OpponentMatches", {
                      opponentName: opponent.name,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${opponent.name}: won ${opponent.wins}, lost ${opponent.losses}, drawn ${opponent.draws}`}
                  style={({ pressed }) => [
                    styles.opponentRow,
                    {
                      backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.avatarText, { color: colors.text }]}>{initialsOf(opponent.name)}</Text>
                  </View>

                  <View style={styles.opponentBody}>
                    <Text style={[styles.opponentName, { color: colors.text }]} numberOfLines={1}>
                      {opponent.name}
                    </Text>
                    <Text style={[styles.opponentMeta, { color: colors.textMuted }]} numberOfLines={1}>
                      {opponent.played} {opponent.played === 1 ? "match" : "matches"}
                      {opponent.lastPlayed ? ` · last ${relativeDate(opponent.lastPlayed).toLowerCase()}` : ""}
                    </Text>
                  </View>

                  <View style={styles.opponentRecord}>
                    <Text style={[styles.opponentScore, { color: colors.text }]}>
                      {opponent.wins}–{opponent.losses}
                      {opponent.draws ? `–${opponent.draws}` : ""}
                    </Text>
                    <Text
                      style={[
                        styles.opponentDiff,
                        {
                          color: diff > 0 ? colors.primary : diff < 0 ? colors.danger : colors.textMuted,
                        },
                      ]}
                    >
                      {diff > 0 ? `+${diff}` : diff} frames
                    </Text>
                  </View>
                </Pressable>
              </SwipeToDelete>
            );
          })}
        </>
      ) : null}

      <TierPaywallModal
        visible={!!paywallFeature}
        onClose={() => setPaywallFeature(null)}
        currentTier={subscription.tier}
        featureLabel={paywallFeature ?? "Premium Features"}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl, gap: 0 },

  actions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  primaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    minHeight: 52,
    borderRadius: RADIUS.md,
  },
  primaryActionText: { fontSize: 16, fontWeight: "800" },
  secondaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    minHeight: 52,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
  },
  secondaryActionText: { flexShrink: 1, fontSize: 16, fontWeight: "700" },
  limitNote: { fontSize: 12, fontWeight: "600", marginTop: SPACING.sm },

  emptyCard: {
    alignItems: "center",
    gap: SPACING.sm,
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginTop: SPACING.lg,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.xs,
  },
  emptyTitle: { fontSize: 18, fontWeight: "800" },
  emptyBody: { fontSize: 14, lineHeight: 20, textAlign: "center" },

  career: { marginTop: SPACING.lg },
  careerStrip: { borderTopWidth: 0, borderBottomWidth: 0 },
  careerFoot: {
    flexDirection: "row",
    borderTopWidth: 1,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
  },
  footCell: { flex: 1, gap: 4 },
  footForm: { flex: 1.4, alignItems: "flex-end" },
  footLabel: { fontFamily: FONTS.boardLabel, fontSize: 12, letterSpacing: 1.6 },
  footValue: {
    fontFamily: FONTS.board,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
  },
  insight: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    marginTop: SPACING.md,
  },

  tournamentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 72,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
  tournamentIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  tournamentBody: { flex: 1 },
  tournamentTitleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: SPACING.sm,
  },
  tournamentName: { flexShrink: 1, fontSize: 16, fontWeight: "700" },
  tournamentDate: { fontSize: 12, fontWeight: "600" },
  tournamentMeta: { fontSize: 12, fontWeight: "600", marginTop: 3 },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginTop: SPACING.sm,
  },
  progressFill: { height: "100%", borderRadius: 2 },

  opponentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 64,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: HIT_TARGET - 4,
    height: HIT_TARGET - 4,
    borderRadius: (HIT_TARGET - 4) / 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: FONTS.board, fontSize: 17, letterSpacing: 0.6 },
  opponentBody: { flex: 1 },
  opponentName: { fontSize: 16, fontWeight: "700" },
  opponentMeta: { fontSize: 12, fontWeight: "600", marginTop: 3 },
  opponentRecord: { alignItems: "flex-end" },
  opponentScore: {
    fontFamily: FONTS.board,
    fontSize: 24,
    fontVariant: ["tabular-nums"],
  },
  opponentDiff: {
    fontFamily: FONTS.boardLabel,
    fontSize: 12,
    letterSpacing: 0.8,
    marginTop: -2,
  },
});
