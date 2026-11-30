import React, { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShallow } from "zustand/react/shallow";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useSubscriptionAccess } from "../../hooks/useSubscriptionAccess";
import { useAuthStore, useTournamentsStore } from "../../store";
import { useCommunityStore } from "../../store/communityStore";
import { useDialog } from "../../components/ui/DialogProvider";
import { TierPaywallModal } from "../../components/subscription";
import { CommunityAvatar } from "../../components/community/CommunityAvatar";
import { nameOf, type PublicProfile } from "../../features/community/types";
import { leagueTieCount } from "../../features/tournaments/leagueSchedule";
import { leagueWeekCount, weekDate } from "../../features/tournaments/league";
import { FONTS, HIT_TARGET, RADIUS, SPACING, isSubscriptionLimitError } from "../../constants";
import { parseDateKey, toLocalDateKey, todayKey } from "../../utils/date";
import type { LeagueMatchLength, LeagueScoring, MatchesStackParamList } from "../../types";

const BEST_OF = [1, 3, 5, 7, 9, 11];
const PLAY_ALL = [2, 3, 4, 5, 6, 8, 10];
const MEETINGS = [1, 2, 3, 4];
const CADENCE: Array<{ days: number | null; label: string }> = [
  { days: 7, label: "Weekly" },
  { days: 14, label: "Every 2 weeks" },
  { days: null, label: "No set dates" },
];

const longDate = (key: string) =>
  parseDateKey(key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/**
 * Setting up a league: who is in it, how the table scores, how long a match is, and when each
 * week's matches are due. One page rather than steps, because a league is set up once and then
 * lived in for weeks - everything it will do is on show before it is made.
 */
export const NewLeagueScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList>>();
  const prefill = useRoute<RouteProp<MatchesStackParamList, "NewLeague">>().params?.prefill;
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dialog = useDialog();
  const subscription = useSubscriptionAccess();
  const createTournament = useTournamentsStore((state) => state.createTournament);

  const [name, setName] = useState(prefill?.name ?? "");
  const [season, setSeason] = useState("");
  const [players, setPlayers] = useState<string[]>(prefill?.participants ?? []);
  const [playerIds, setPlayerIds] = useState<Record<string, string>>(prefill?.participantIds ?? {});
  const [typedPlayer, setTypedPlayer] = useState("");
  const [scoring, setScoring] = useState<LeagueScoring>(prefill?.scoring ?? "match");
  const [length, setLength] = useState<LeagueMatchLength>(prefill?.matchLength ?? "best_of");
  const [frames, setFrames] = useState(prefill?.frames ?? 3);
  const [meetings, setMeetings] = useState(prefill?.meetings ?? 1);
  const [cadence, setCadence] = useState<number | null>(prefill?.daysBetween ?? 7);
  const [startDate, setStartDate] = useState(todayKey());
  const [saving, setSaving] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // Friends can be added by tapping them, so it is clear which player is who.
  const me = useAuthStore((state) => state.user?.id ?? null);
  const { friendships, profiles } = useCommunityStore(
    useShallow((state) => ({ friendships: state.friendships, profiles: state.profiles }))
  );
  const friends = useMemo(
    () =>
      friendships
        .filter((item) => item.status === "accepted")
        .map((item) => profiles[item.requester === me ? item.addressee : item.requester])
        .filter((profile): profile is PublicProfile => Boolean(profile))
        .sort((a, b) => nameOf(a).localeCompare(nameOf(b))),
    [friendships, me, profiles]
  );
  const friendIn = (profile: PublicProfile) => Object.values(playerIds).includes(profile.id);
  const profileFor = (player: string) => {
    const id = playerIds[player];
    return id ? (profiles[id] ?? null) : null;
  };

  const has = (player: string) => players.some((item) => item.toLowerCase() === player.toLowerCase());

  const addTyped = () => {
    const player = typedPlayer.trim().replace(/\s+/g, " ");
    if (!player) return;
    if (has(player)) {
      dialog.alert({
        title: `${player} is already in`,
        message: "Each player needs a different name, so the table can tell them apart.",
        icon: "account-alert-outline",
        confirmLabel: "OK",
      });
      return;
    }
    setPlayers((list) => [...list, player]);
    setTypedPlayer("");
  };

  const toggleFriend = (profile: PublicProfile) => {
    if (friendIn(profile)) {
      const player = Object.keys(playerIds).find((key) => playerIds[key] === profile.id);
      if (player) removePlayer(player);
      return;
    }
    let player = nameOf(profile);
    // Two friends can share a name; the second goes in with their handle.
    if (has(player)) player = profile.handle ? `${player} (@${profile.handle})` : `${player} 2`;
    setPlayers((list) => [...list, player]);
    setPlayerIds((ids) => ({ ...ids, [player]: profile.id }));
  };

  const removePlayer = (player: string) => {
    setPlayers((list) => list.filter((item) => item !== player));
    setPlayerIds((ids) => Object.fromEntries(Object.entries(ids).filter(([key]) => key !== player)));
  };

  const chooseLength = (next: LeagueMatchLength) => {
    setLength(next);
    // Keep the number of frames sensible for the kind of match.
    const options = next === "best_of" ? BEST_OF : PLAY_ALL;
    if (!options.includes(frames)) setFrames(next === "best_of" ? 3 : 4);
  };

  const ties = leagueTieCount(players.length, meetings);
  const weeks = leagueWeekCount(players.length, meetings);
  const lastWeek = cadence ? weekDate(startDate, cadence, weeks) : null;
  const ready = name.trim().length > 0 && players.length >= 2 && !saving;

  const create = async () => {
    if (!subscription.canCreateTournament) {
      setShowPaywall(true);
      return;
    }
    if (!ready) return;
    setSaving(true);
    try {
      const tournamentId = await createTournament({
        name: name.trim(),
        tournamentType: "league",
        entryMode: "singles",
        pairingMode: "random",
        bestOfFrames: frames,
        meetings,
        participants: players,
        participantIds: playerIds,
        scoring,
        matchLength: length,
        season: season.trim() || undefined,
        startDate: cadence ? startDate : undefined,
        daysBetween: cadence ?? undefined,
        previousChampion: prefill?.previousChampion,
      });
      navigation.replace("LeagueDetail", { tournamentId });
    } catch (error) {
      if (isSubscriptionLimitError(error)) setShowPaywall(true);
      else
        dialog.alert({
          title: "Could not create the league",
          message: "Nothing was saved, so your setup is still here. Check your connection and try again.",
          tone: "danger",
          icon: "wifi-off",
        });
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }];

  const Chip = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? colors.onPrimary : colors.text }]}>{label}</Text>
    </Pressable>
  );

  const Option = ({
    title,
    detail,
    icon,
    selected,
    onPress,
  }: {
    title: string;
    detail: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
    selected: boolean;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.option,
        {
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primary + "14" : colors.surface,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={selected ? colors.primary : colors.textMuted} />
      <View style={styles.flex}>
        <Text style={[styles.optionTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.optionDetail, { color: colors.textMuted }]}>{detail}</Text>
      </View>
      <MaterialCommunityIcons
        name={selected ? "radiobox-marked" : "radiobox-blank"}
        size={20}
        color={selected ? colors.primary : colors.textMuted}
      />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Name */}
        <Text style={[styles.label, { color: colors.textMuted }]}>LEAGUE</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="League name, e.g. Thursday Club League"
          placeholderTextColor={colors.textMuted}
          maxLength={60}
          autoCapitalize="words"
          accessibilityLabel="League name"
          style={inputStyle}
        />
        <TextInput
          value={season}
          onChangeText={setSeason}
          placeholder="Season (optional), e.g. Winter 2026"
          placeholderTextColor={colors.textMuted}
          maxLength={60}
          autoCapitalize="words"
          accessibilityLabel="Season"
          style={inputStyle}
        />

        {/* Players */}
        <Text style={[styles.label, { color: colors.textMuted }]}>
          PLAYERS{players.length ? ` · ${players.length}` : ""}
        </Text>
        <View style={styles.addRow}>
          <TextInput
            value={typedPlayer}
            onChangeText={setTypedPlayer}
            onSubmitEditing={addTyped}
            placeholder="Add a player by name"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            blurOnSubmit={false}
            accessibilityLabel="Player name"
            style={[inputStyle, styles.flex]}
          />
          <Pressable
            onPress={addTyped}
            disabled={!typedPlayer.trim()}
            accessibilityRole="button"
            accessibilityLabel="Add the player"
            style={[styles.addButton, { backgroundColor: colors.primary, opacity: typedPlayer.trim() ? 1 : 0.5 }]}
          >
            <MaterialCommunityIcons name="plus" size={22} color={colors.onPrimary} />
          </Pressable>
        </View>

        {friends.length ? (
          <>
            <Text style={[styles.help, { color: colors.textMuted }]}>Or tap a friend to add them:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.friends}>
              {friends.map((profile) => {
                const selected = friendIn(profile);
                return (
                  <Pressable
                    key={profile.id}
                    onPress={() => toggleFriend(profile)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={nameOf(profile)}
                    style={[
                      styles.friend,
                      {
                        borderColor: selected ? colors.primary : colors.border,
                        backgroundColor: selected ? colors.primary + "14" : colors.surface,
                      },
                    ]}
                  >
                    <CommunityAvatar profile={profile} size={28} />
                    <Text style={[styles.friendName, { color: colors.text }]} numberOfLines={1}>
                      {nameOf(profile)}
                    </Text>
                    {selected ? <MaterialCommunityIcons name="check" size={16} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : null}

        {players.length ? (
          <View style={[styles.players, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {players.map((player, index) => {
              const profile = profileFor(player);
              return (
                <View
                  key={player}
                  style={[
                    styles.player,
                    index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null,
                  ]}
                >
                  {profile ? (
                    <CommunityAvatar profile={profile} size={28} />
                  ) : (
                    <View style={[styles.initial, { backgroundColor: colors.surfaceMuted }]}>
                      <Text style={[styles.initialText, { color: colors.text }]}>{player.charAt(0).toUpperCase()}</Text>
                    </View>
                  )}
                  <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
                    {player}
                  </Text>
                  <Pressable
                    onPress={() => removePlayer(player)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${player}`}
                    hitSlop={10}
                  >
                    <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[styles.help, { color: colors.textMuted }]}>A league needs at least two players.</Text>
        )}

        {/* Points */}
        <Text style={[styles.label, { color: colors.textMuted }]}>HOW THE TABLE IS SCORED</Text>
        <Option
          title="Points for the result"
          detail="3 points for a win, 1 for a draw."
          icon="trophy-outline"
          selected={scoring === "match"}
          onPress={() => setScoring("match")}
        />
        <Option
          title="A point for every frame"
          detail="Each frame won is a point, so every frame counts."
          icon="numeric"
          selected={scoring === "frames"}
          onPress={() => setScoring("frames")}
        />

        {/* Match length */}
        <Text style={[styles.label, { color: colors.textMuted }]}>EACH MATCH</Text>
        <View style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}>
          {(
            [
              { value: "best_of", label: "Best of" },
              { value: "fixed", label: "Play every frame" },
            ] as const
          ).map((option) => {
            const selected = length === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => chooseLength(option.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.segmentItem, selected ? { backgroundColor: colors.surface } : null]}
              >
                <Text style={[styles.segmentText, { color: selected ? colors.text : colors.textMuted }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.chips}>
          {(length === "best_of" ? BEST_OF : PLAY_ALL).map((value) => (
            <Chip
              key={value}
              label={length === "best_of" ? `Best of ${value}` : `${value} frames`}
              selected={frames === value}
              onPress={() => setFrames(value)}
            />
          ))}
        </View>
        <Text style={[styles.help, { color: colors.textMuted }]}>
          {length === "best_of"
            ? `A match ends when someone wins ${Math.floor(frames / 2) + 1} ${Math.floor(frames / 2) + 1 === 1 ? "frame" : "frames"}.`
            : `All ${frames} frames are played${frames % 2 === 0 ? `, so a match can finish ${frames / 2}-${frames / 2}` : ""}.`}
        </Text>

        <Text style={[styles.label, { color: colors.textMuted }]}>EVERYONE PLAYS EVERYONE</Text>
        <View style={styles.chips}>
          {MEETINGS.map((value) => (
            <Chip
              key={value}
              label={value === 1 ? "Once" : value === 2 ? "Twice" : `${value} times`}
              selected={meetings === value}
              onPress={() => setMeetings(value)}
            />
          ))}
        </View>

        {/* Dates */}
        <Text style={[styles.label, { color: colors.textMuted }]}>MATCH WEEKS</Text>
        <View style={styles.chips}>
          {CADENCE.map((option) => (
            <Chip
              key={option.label}
              label={option.label}
              selected={cadence === option.days}
              onPress={() => setCadence(option.days)}
            />
          ))}
        </View>
        {cadence ? (
          <View style={[styles.dateRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.dateLabel, { color: colors.text }]}>Week 1</Text>
            <DateTimePicker
              value={parseDateKey(startDate)}
              mode="date"
              display={Platform.OS === "ios" ? "compact" : "default"}
              onChange={(_, value) => value && setStartDate(toLocalDateKey(value))}
              themeVariant={isDark ? "dark" : "light"}
              accentColor={colors.primary}
            />
          </View>
        ) : (
          <Text style={[styles.help, { color: colors.textMuted }]}>
            Matches are still grouped into weeks, so nobody plays twice in one, but without dates.
          </Text>
        )}

        {/* What it comes to */}
        {players.length >= 2 ? (
          <View style={[styles.summary, { backgroundColor: colors.board, borderColor: colors.boardRule }]}>
            <Text style={[styles.summaryKicker, { color: colors.boardRule }]}>THE SEASON</Text>
            <Text style={[styles.summaryText, { color: colors.boardText }]}>
              {players.length} players · {ties} {ties === 1 ? "match" : "matches"} over {weeks}{" "}
              {weeks === 1 ? "week" : "weeks"}
            </Text>
            {cadence && lastWeek ? (
              <Text style={[styles.summaryMeta, { color: colors.boardMuted }]}>
                {weeks === 1 ? longDate(startDate) : `${longDate(startDate)} to ${longDate(lastWeek)}`}
              </Text>
            ) : null}
            {players.length % 2 === 1 ? (
              <Text style={[styles.summaryMeta, { color: colors.boardMuted }]}>
                With an odd number, one player sits out each week.
              </Text>
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={create}
          disabled={!ready}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.create,
            { backgroundColor: colors.primary, opacity: !ready ? 0.5 : pressed ? 0.85 : 1 },
          ]}
        >
          <MaterialCommunityIcons name="table-large" size={20} color={colors.onPrimary} />
          <Text style={[styles.createText, { color: colors.onPrimary }]}>{saving ? "Creating…" : "Create league"}</Text>
        </Pressable>
      </ScrollView>

      <TierPaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        currentTier={subscription.tier}
        featureLabel="Monthly Tournament Limit"
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: SPACING.lg, gap: SPACING.sm },
  label: { fontFamily: FONTS.boardLabel, fontSize: 13, letterSpacing: 1.2, marginTop: SPACING.md },
  help: { fontSize: 13, lineHeight: 18 },
  input: {
    minHeight: HIT_TARGET + 4,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    fontSize: 16,
  },
  addRow: { flexDirection: "row", gap: SPACING.sm },
  addButton: {
    width: HIT_TARGET + 4,
    minHeight: HIT_TARGET + 4,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  friends: { gap: SPACING.sm, paddingVertical: 2 },
  friend: {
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
  friendName: { flexShrink: 1, fontSize: 14, fontWeight: "700" },
  players: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md },
  player: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: HIT_TARGET },
  playerName: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: "700" },
  initial: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  initialText: { fontSize: 13, fontWeight: "800" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: HIT_TARGET + 16,
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  optionTitle: { fontSize: 15, fontWeight: "800" },
  optionDetail: { fontSize: 13, marginTop: 2 },
  segment: { flexDirection: "row", borderRadius: RADIUS.md, padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: HIT_TARGET,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
  },
  segmentText: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { fontSize: 14, fontWeight: "700" },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.sm,
    minHeight: HIT_TARGET + 8,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  dateLabel: { fontSize: 15, fontWeight: "700" },
  summary: { borderTopWidth: 1, borderBottomWidth: 1, borderRadius: RADIUS.md, padding: SPACING.md, gap: 4, marginTop: SPACING.md },
  summaryKicker: { fontFamily: FONTS.boardLabel, fontSize: 13, letterSpacing: 1.2 },
  summaryText: { fontSize: 16, fontWeight: "800" },
  summaryMeta: { fontSize: 13 },
  create: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    minHeight: HIT_TARGET + 10,
    borderRadius: RADIUS.md,
    marginTop: SPACING.lg,
  },
  createText: { fontSize: 17, fontWeight: "800" },
});
