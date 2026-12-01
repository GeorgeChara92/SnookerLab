import React, { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../../hooks/useAppTheme";
import { isFollowed, useAuthStore, useTournamentsStore } from "../../store";
import { useUiModeStore } from "../../store/uiModeStore";
import { nameOf } from "../../features/community/types";
import { useOrganisers } from "../../hooks/useOrganisers";
import { useCommunityStore } from "../../store/communityStore";
import { useDialog } from "../../components/ui/DialogProvider";
import { SyncBanner } from "../../components/ui/SyncBanner";
import { BoardPanel } from "../../components/scoreboard/Scoreboard";
import { CommunityAvatar } from "../../components/community/CommunityAvatar";
import { LeagueFixtureCard } from "../../components/tournaments/LeagueFixtureCard";
import { computeLeagueStandings, describePoints, pointsFor } from "../../features/tournaments/leagueStandings";
import { currentWeek, leagueBreaks, leagueTitle, leagueWeeks } from "../../features/tournaments/league";
import { DISPLAY_TEXT_SCALE, FONTS, HIT_TARGET, RADIUS, SPACING } from "../../constants";
import { parseDateKey } from "../../utils/date";
import type { MatchesStackParamList, TournamentFrameScore } from "../../types";

type Tab = "table" | "fixtures" | "breaks";

const shortDate = (key: string) => parseDateKey(key).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const longDate = (key: string) =>
  parseDateKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

/**
 * A league: the table, each match week's fixtures with their dates, and the breaks made. Results
 * are entered on the fixtures themselves, frame by frame.
 */
export const LeagueDetailScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const { tournamentId } = useRoute<RouteProp<MatchesStackParamList, "LeagueDetail">>().params;
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dialog = useDialog();
  const league = useTournamentsStore((state) => state.tournaments.find((item) => item.id === tournamentId));
  const updateFixtureResult = useTournamentsStore((state) => state.updateFixtureResult);
  const deleteTournament = useTournamentsStore((state) => state.deleteTournament);
  const profiles = useOrganisers([league]);
  // Everyone in it who is on Snookered, for their avatars, whoever's league it is.
  const ensureProfiles = useCommunityStore((state) => state.ensureProfiles);
  const memberIds = Object.values(league?.participant_ids ?? {}).join(",");
  useEffect(() => {
    if (memberIds) void ensureProfiles(memberIds.split(","));
  }, [memberIds, ensureProfiles]);
  const me = useAuthStore((state) => state.user?.id ?? null);
  const coachView = useUiModeStore((state) => state.viewMode === "coach");
  const hydrate = useTournamentsStore((state) => state.hydrateTournamentsForUser);
  // Opened from a notification before the league has loaded: fetch it once.
  const [looking, setLooking] = useState(false);
  const missing = !league;
  useEffect(() => {
    if (!missing || !me) return;
    setLooking(true);
    hydrate(me)
      .catch(() => undefined)
      .finally(() => setLooking(false));
  }, [missing, me, hydrate]);

  const [tab, setTab] = useState<Tab>("table");
  // Opens on the first week with a match to play, and stays there as its results go in.
  const [week, setWeek] = useState<number | null>(() =>
    league ? currentWeek(leagueWeeks(league.fixtures, league.start_date, league.days_between)) : null
  );
  const [player, setPlayer] = useState<string | null>(null);

  const scoring = league?.scoring ?? "match";
  const length = league?.match_length ?? "best_of";
  const players = useMemo(() => (league?.participants ?? []).filter((name) => !/^BYE\b/i.test(name)), [league]);
  const standings = useMemo(
    () => (league ? computeLeagueStandings(players, league.fixtures, scoring, league.points) : []),
    [league, players, scoring]
  );
  const weeks = useMemo(
    () => (league ? leagueWeeks(league.fixtures, league.start_date, league.days_between) : []),
    [league]
  );
  const breaks = useMemo(() => (league ? leagueBreaks(league.fixtures) : []), [league]);

  if (!league) {
    return (
      <View style={[styles.missing, { backgroundColor: colors.background }]}>
        <MaterialCommunityIcons name="table-large" size={32} color={colors.textMuted} />
        <Text style={[styles.missingText, { color: colors.textMuted }]}>
          {looking ? "Loading the league…" : "This league has been deleted, or you are no longer in it."}
        </Text>
      </View>
    );
  }

  // Someone else's league the player is in: to follow, not to change.
  const followed = isFollowed(league, me);
  const organiser = followed && league.owner_id ? profiles[league.owner_id] : undefined;

  const done = league.fixtures.filter((fixture) => fixture.status === "completed").length;
  const total = league.fixtures.length;
  const finished = total > 0 && done === total;
  const champion = finished ? standings[0]?.name : null;
  const shownWeek = week ?? currentWeek(weeks);
  const thisWeek = weeks.find((item) => item.round === shownWeek);

  const idOf = (name: string) => league.participant_ids?.[name];
  // Coach view has no Community tab to open a profile in.
  const canOpenPlayer = (name: string) => Boolean(idOf(name)) && !coachView;
  const openPlayer = (name: string) => {
    const userId = idOf(name);
    if (userId && !coachView)
      (navigation as any).navigate("Community", { screen: "PlayerProfile", params: { userId }, initial: false });
  };

  /** A player's name, with their avatar when they are an app friend. */
  const renderName = (name: string, emphasis = false, size = 24) => {
    const id = idOf(name);
    const profile = id ? profiles[id] : undefined;
    return (
      <View style={styles.name}>
        {profile ? (
          <CommunityAvatar profile={profile} size={size} />
        ) : (
          <View style={[styles.initial, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceMuted }]}>
            <Text style={[styles.initialText, { color: colors.textMuted }]}>{name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <Text
          numberOfLines={1}
          style={[styles.nameText, { color: colors.text, fontWeight: emphasis ? "800" : "600" }]}
        >
          {name}
        </Text>
      </View>
    );
  };

  const save = (fixtureId: string) => (frames: TournamentFrameScore[], highBreaks: { a?: number; b?: number }) => {
    void updateFixtureResult(league.id, fixtureId, { frameScores: frames, highBreaks });
  };

  const newSeason = () =>
    navigation.navigate("NewLeague", {
      prefill: {
        name: league.name,
        participants: players,
        participantIds: league.participant_ids,
        scoring,
        points: league.points,
        matchLength: length,
        frames: league.best_of_frames,
        meetings: Math.max(1, Math.round(total / Math.max(1, (players.length * (players.length - 1)) / 2))),
        daysBetween: league.days_between,
        previousChampion: champion ?? undefined,
      },
    });

  const confirmDelete = () =>
    dialog.confirm({
      title: "Delete this league?",
      message: "Every fixture, result and break goes with it. This cannot be undone.",
      tone: "danger",
      icon: "trash-can-outline",
      confirmLabel: "Delete league",
      cancelLabel: "Keep it",
      onConfirm: async () => {
        try {
          await deleteTournament(league.id);
          navigation.goBack();
        } catch {
          dialog.alert({
            title: "Could not delete the league",
            message: "It is still here. Check your connection and try again.",
            tone: "danger",
            icon: "wifi-off",
          });
        }
      },
    });

  const format = length === "best_of" ? `Best of ${league.best_of_frames}` : `${league.best_of_frames} frames`;
  const fixturesShown = player
    ? weeks
        .map((item) => ({ ...item, fixtures: item.fixtures.filter((f) => f.participant_a === player || f.participant_b === player) }))
        .filter((item) => item.fixtures.length)
    : thisWeek
      ? [thisWeek]
      : [];

  return (
    // Results are typed into the fixture cards, so the keyboard must not cover the one being filled in.
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* The league */}
        <BoardPanel kicker={league.season ? `LEAGUE · ${league.season.toUpperCase()}` : "LEAGUE"} aside={`${done}/${total} PLAYED`}>
          <Text maxFontSizeMultiplier={DISPLAY_TEXT_SCALE} style={[styles.title, { color: colors.boardText }]} numberOfLines={2}>
            {league.name}
          </Text>
          <View style={styles.facts}>
            {[
              { value: String(players.length), label: "Players" },
              { value: format, label: "Each match" },
              {
                value: scoring === "frames" ? "Per frame" : scoring === "custom" ? "Custom" : "3-1-0",
                label: "Points",
              },
            ].map((fact) => (
              <View key={fact.label} style={styles.fact}>
                <Text maxFontSizeMultiplier={DISPLAY_TEXT_SCALE} style={[styles.factValue, { color: colors.boardText }]} numberOfLines={1}>
                  {fact.value}
                </Text>
                <Text style={[styles.factLabel, { color: colors.boardMuted }]}>{fact.label}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.track, { backgroundColor: colors.boardMuted + "40" }]}>
            <View style={[styles.fill, { width: `${total ? (done / total) * 100 : 0}%`, backgroundColor: colors.boardRule }]} />
          </View>
          {followed ? (
            <Text style={[styles.factLabel, { color: colors.boardMuted, marginTop: SPACING.sm }]}>
              Run by {organiser ? nameOf(organiser) : "another player"}. You can follow it here; they enter the results.
            </Text>
          ) : null}
          {champion ? (
            <View style={styles.champion}>
              <MaterialCommunityIcons name="trophy" size={18} color={colors.boardRule} />
              <Text style={[styles.championText, { color: colors.boardText }]}>{champion} wins {leagueTitle(league.name, league.season)}</Text>
            </View>
          ) : league.previous_champion ? (
            <Text style={[styles.factLabel, { color: colors.boardMuted, marginTop: SPACING.sm }]}>
              Last season&apos;s champion: {league.previous_champion}
            </Text>
          ) : null}
        </BoardPanel>

        <SyncBanner scope="tournaments" noun="result" />

        {/* Tabs */}
        <View style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}>
          {(
            [
              { value: "table", label: "Table" },
              { value: "fixtures", label: "Fixtures" },
              { value: "breaks", label: "Breaks" },
            ] as const
          ).map((option) => {
            const selected = tab === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setTab(option.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.segmentItem, selected ? { backgroundColor: colors.surface } : null]}
              >
                <Text style={[styles.segmentText, { color: selected ? colors.text : colors.textMuted }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {tab === "table" ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.tableRow}>
              <Text style={[styles.pos, { color: colors.textMuted }]}>#</Text>
              <Text style={[styles.tableHeadName, { color: colors.textMuted }]}>Player</Text>
              {["P", "W", "D", "L", "F", "A"].map((head) => (
                <Text key={head} style={[styles.cell, styles.head, { color: colors.textMuted }]}>
                  {head}
                </Text>
              ))}
              <Text style={[styles.pts, styles.head, { color: colors.textMuted }]}>Pts</Text>
            </View>
            {standings.map((row, index) => (
              <Pressable
                key={row.name}
                onPress={canOpenPlayer(row.name) ? () => openPlayer(row.name) : undefined}
                disabled={!canOpenPlayer(row.name)}
                accessibilityRole={canOpenPlayer(row.name) ? "button" : "text"}
                accessibilityLabel={`${index + 1}, ${row.name}: played ${row.p}, won ${row.w}, drawn ${row.d}, lost ${row.l}, frames ${row.f} for ${row.a} against, ${row.pts} points`}
                style={[
                  styles.tableRow,
                  { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                  index === 0 && row.p > 0 ? { backgroundColor: colors.primary + "12" } : null,
                ]}
              >
                <Text style={[styles.pos, { color: index === 0 && row.p > 0 ? colors.primary : colors.textMuted }]}>{index + 1}</Text>
                <View style={styles.tableName}>{renderName(row.name, index === 0 && row.p > 0, 22)}</View>
                {[row.p, row.w, row.d, row.l, row.f, row.a].map((value, cell) => (
                  <Text key={cell} style={[styles.cell, { color: colors.text }]}>
                    {value}
                  </Text>
                ))}
                <Text style={[styles.pts, { color: colors.text }]}>{row.pts}</Text>
              </Pressable>
            ))}
            <Text style={[styles.note, { color: colors.textMuted }]}>
              {(() => {
                const words = describePoints(pointsFor(scoring, league.points));
                return `${words.charAt(0).toUpperCase()}${words.slice(1)}. Level players are split by frame difference, then the head-to-head.`;
              })()}
            </Text>
          </View>
        ) : null}

        {tab === "fixtures" ? (
          <>
            {/* Whose matches */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
              {[null, ...players].map((name) => {
                const selected = player === name;
                return (
                  <Pressable
                    key={name ?? "everyone"}
                    onPress={() => setPlayer(name)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={[
                      styles.pill,
                      { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border },
                    ]}
                  >
                    <Text style={[styles.pillText, { color: selected ? colors.onPrimary : colors.text }]} numberOfLines={1}>
                      {name ?? "This week"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Which week */}
            {!player && weeks.length > 1 ? (
              <View style={styles.weekNav}>
                <Pressable
                  onPress={() => shownWeek && setWeek(Math.max(1, shownWeek - 1))}
                  disabled={!shownWeek || shownWeek <= weeks[0].round}
                  accessibilityRole="button"
                  accessibilityLabel="Previous week"
                  style={[styles.weekArrow, { borderColor: colors.border, opacity: shownWeek && shownWeek > weeks[0].round ? 1 : 0.4 }]}
                >
                  <MaterialCommunityIcons name="chevron-left" size={22} color={colors.text} />
                </Pressable>
                <View style={styles.weekLabel}>
                  <Text style={[styles.weekTitle, { color: colors.text }]}>
                    Week {shownWeek} of {weeks.length}
                  </Text>
                  {thisWeek?.date ? (
                    <Text style={[styles.weekDate, { color: colors.textMuted }]}>{longDate(thisWeek.date)}</Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => shownWeek && setWeek(Math.min(weeks[weeks.length - 1].round, shownWeek + 1))}
                  disabled={!shownWeek || shownWeek >= weeks[weeks.length - 1].round}
                  accessibilityRole="button"
                  accessibilityLabel="Next week"
                  style={[
                    styles.weekArrow,
                    { borderColor: colors.border, opacity: shownWeek && shownWeek < weeks[weeks.length - 1].round ? 1 : 0.4 },
                  ]}
                >
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.text} />
                </Pressable>
              </View>
            ) : null}

            {fixturesShown.map((item) => (
              <View key={item.round} style={styles.week}>
                {player ? (
                  <Text style={[styles.weekHeading, { color: colors.textMuted }]}>
                    WEEK {item.round}
                    {item.date ? ` · ${shortDate(item.date).toUpperCase()}` : ""}
                  </Text>
                ) : null}
                {item.fixtures.map((fixture) => (
                  <LeagueFixtureCard
                    key={fixture.id}
                    fixture={fixture}
                    length={length}
                    onSave={save(fixture.id)}
                    renderName={(name, emphasis) => renderName(name, emphasis)}
                    readOnly={followed}
                  />
                ))}
              </View>
            ))}
            {!player && thisWeek && players.length % 2 === 1 ? (
              <Text style={[styles.note, { color: colors.textMuted }]}>
                {players.find((name) => !thisWeek.fixtures.some((f) => f.participant_a === name || f.participant_b === name))} sits
                this week out.
              </Text>
            ) : null}
          </>
        ) : null}

        {tab === "breaks" ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {breaks.length ? (
              breaks.slice(0, 20).map((made, index) => (
                <View
                  key={`${made.fixtureId}-${made.player}`}
                  style={[styles.breakRow, index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null]}
                >
                  <Text maxFontSizeMultiplier={DISPLAY_TEXT_SCALE} style={[styles.breakPoints, { color: index === 0 ? colors.primary : colors.text }]}>
                    {made.points}
                  </Text>
                  <View style={styles.breakWho}>
                    {renderName(made.player, index === 0, 22)}
                    <Text style={[styles.breakMeta, { color: colors.textMuted }]} numberOfLines={1}>
                      v {made.opponent} · Week {made.round}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={[styles.empty, { color: colors.textMuted }]}>
                No breaks yet. Add each player&apos;s highest break when you enter a result, and the best of them show here.
              </Text>
            )}
          </View>
        ) : null}

        {/* What next: the organiser's to decide */}
        {followed ? null : (
          <>
            <Pressable
              onPress={newSeason}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondary,
                { borderColor: finished ? colors.primary : colors.border, backgroundColor: pressed ? colors.surfaceMuted : colors.surface },
              ]}
            >
              <MaterialCommunityIcons name="calendar-refresh-outline" size={20} color={finished ? colors.primary : colors.text} />
              <Text style={[styles.secondaryText, { color: finished ? colors.primary : colors.text }]}>Start a new season</Text>
            </Pressable>
            <Pressable onPress={confirmDelete} accessibilityRole="button" style={styles.delete}>
              <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.danger} />
              <Text style={[styles.deleteText, { color: colors.danger }]}>Delete league</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: SPACING.lg, gap: SPACING.md },
  missing: { flex: 1, alignItems: "center", justifyContent: "center", gap: SPACING.sm, padding: SPACING.xl },
  missingText: { fontSize: 15 },
  title: { fontFamily: FONTS.boardHeavy, fontSize: 30, lineHeight: 34, marginTop: 4 },
  facts: { flexDirection: "row", gap: SPACING.md, marginTop: SPACING.md },
  fact: { flex: 1, minWidth: 0 },
  factValue: { fontFamily: FONTS.boardHeavy, fontSize: 20 },
  factLabel: { fontSize: 12 },
  track: { height: 4, borderRadius: 2, overflow: "hidden", marginTop: SPACING.md },
  fill: { height: 4 },
  champion: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginTop: SPACING.md },
  championText: { flex: 1, fontSize: 15, fontWeight: "800" },
  segment: { flexDirection: "row", borderRadius: RADIUS.md, padding: 4, gap: 4 },
  segmentItem: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: HIT_TARGET - 4, borderRadius: RADIUS.sm },
  segmentText: { fontSize: 14, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs },
  tableRow: { flexDirection: "row", alignItems: "center", minHeight: 40, gap: 2 },
  head: { fontSize: 11, fontWeight: "800" },
  pos: { width: 20, fontSize: 13, fontWeight: "800", textAlign: "center" },
  tableHeadName: { flex: 1, fontSize: 11, fontWeight: "800", paddingLeft: 4 },
  tableName: { flex: 1, minWidth: 0, paddingLeft: 4 },
  cell: { width: 24, fontSize: 13, fontWeight: "600", textAlign: "center", fontVariant: ["tabular-nums"] },
  pts: { width: 32, fontSize: 14, fontWeight: "800", textAlign: "center", fontVariant: ["tabular-nums"] },
  note: { fontSize: 12, lineHeight: 17, paddingVertical: SPACING.sm, paddingHorizontal: 4 },
  name: { flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  nameText: { flexShrink: 1, fontSize: 14 },
  initial: { alignItems: "center", justifyContent: "center" },
  initialText: { fontSize: 11, fontWeight: "800" },
  pills: { gap: SPACING.sm },
  pill: { minHeight: 36, maxWidth: 160, paddingHorizontal: SPACING.md, borderWidth: 1, borderRadius: RADIUS.pill, justifyContent: "center" },
  pillText: { fontSize: 13, fontWeight: "700" },
  weekNav: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  weekArrow: { width: HIT_TARGET, height: HIT_TARGET, borderWidth: 1, borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  weekLabel: { flex: 1, alignItems: "center" },
  weekTitle: { fontSize: 16, fontWeight: "800" },
  weekDate: { fontSize: 13, marginTop: 2 },
  week: { gap: SPACING.sm },
  weekHeading: { fontFamily: FONTS.boardLabel, fontSize: 13, letterSpacing: 1.2, marginTop: SPACING.sm },
  breakRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, minHeight: HIT_TARGET + 8, paddingHorizontal: 4 },
  breakPoints: { fontFamily: FONTS.boardHeavy, fontSize: 26, width: 52, textAlign: "center" },
  breakWho: { flex: 1, minWidth: 0, gap: 2 },
  breakMeta: { fontSize: 12 },
  empty: { fontSize: 14, lineHeight: 20, padding: SPACING.md, textAlign: "center" },
  secondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    minHeight: HIT_TARGET + 4,
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
  },
  secondaryText: { fontSize: 16, fontWeight: "800" },
  delete: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: HIT_TARGET },
  deleteText: { fontSize: 15, fontWeight: "700" },
});
