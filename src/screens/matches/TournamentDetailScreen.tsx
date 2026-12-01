import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, Vibration, View } from "react-native";
import { StackActions, useNavigation, useRoute, type NavigationProp, type RouteProp } from "@react-navigation/native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useDialog } from "../../components/ui/DialogProvider";
import { useAppTheme } from "../../hooks/useAppTheme";
import { isFollowed, useAuthStore, useTournamentsStore } from "../../store";
import { useOrganisers } from "../../hooks/useOrganisers";
import { nameOf } from "../../features/community/types";
import type { MatchesStackParamList, TournamentFixture, TournamentFrameScore } from "../../types";
import { buildBracketRounds } from "../../features/tournaments/knockout";
import { RADIUS, SCRIM, SPACING } from "../../constants";
import { SyncBanner } from "../../components/ui/SyncBanner";

const triggerHaptic = async (type: "light" | "success") => {
  try {
    if (type === "light") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    Vibration.vibrate(type === "light" ? 10 : 18);
  }
};

const FixtureRow = ({
  fixture,
  onSave,
  colors,
  delay,
  collapsible = false,
  initialExpanded = true,
  readOnly = false,
  caption,
}: {
  fixture: TournamentFixture;
  onSave: (fixtureId: string, frameScores: TournamentFrameScore[]) => void;
  colors: any;
  delay: number;
  collapsible?: boolean;
  initialExpanded?: boolean;
  /** Someone else's tournament the player follows: scores show, entry does not. */
  readOnly?: boolean;
  /** Small label above the tie, e.g. which meeting of a league pairing this is. */
  caption?: string;
}) => {
  const dialog = useDialog();
  const isByeA = /^BYE\b/i.test(fixture.participant_a);
  const isByeB = /^BYE\b/i.test(fixture.participant_b);
  const isAutoAdvanced = (isByeA && !isByeB) || (isByeB && !isByeA);
  const isLive = fixture.status === "pending" && fixture.participant_a !== "TBD" && fixture.participant_b !== "TBD" && !isAutoAdvanced;
  const statusLabel = fixture.status === "completed" ? "Completed" : isLive ? "Live" : "Upcoming";
  const requiredFrameWins = Math.floor(fixture.best_of_frames / 2) + 1;
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [frames, setFrames] = React.useState(() => {
    const saved = fixture.frame_scores ?? [];
    return Array.from({ length: fixture.best_of_frames }, (_, index) => {
      const existing = saved.find((frame) => frame.frame_number === index + 1);
      return {
        frame_number: index + 1,
        score_a: existing ? String(existing.score_a) : "",
        score_b: existing ? String(existing.score_b) : "",
      };
    });
  });
  const opacity = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(12)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 260, delay, useNativeDriver: true }),
      Animated.timing(shift, { toValue: 0, duration: 260, delay, useNativeDriver: true }),
    ]).start();
  }, [delay, opacity, shift]);

  React.useEffect(() => {
    const saved = fixture.frame_scores ?? [];
    setFrames(
      Array.from({ length: fixture.best_of_frames }, (_, index) => {
        const existing = saved.find((frame) => frame.frame_number === index + 1);
        return {
          frame_number: index + 1,
          score_a: existing ? String(existing.score_a) : "",
          score_b: existing ? String(existing.score_b) : "",
        };
      })
    );
  }, [fixture.best_of_frames, fixture.frame_scores]);

  const saveResult = () => {
    const parsed: TournamentFrameScore[] = [];

    for (const frame of frames) {
      if (!frame.score_a.trim() || !frame.score_b.trim()) continue;
      const scoreA = Number(frame.score_a);
      const scoreB = Number(frame.score_b);
      if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB)) continue;
      if (scoreA === scoreB) continue;

      parsed.push({
        frame_number: frame.frame_number,
        score_a: scoreA,
        score_b: scoreB,
        winner: scoreA > scoreB ? "a" : "b",
      });

      const aWins = parsed.filter((item) => item.winner === "a").length;
      const bWins = parsed.filter((item) => item.winner === "b").length;
      if (aWins >= requiredFrameWins || bWins >= requiredFrameWins) break;
    }

    if (!parsed.length) {
      dialog.alert({
        title: "No frames to save",
        message: "Enter both scores for at least one finished frame. A level frame cannot be saved, so play the re-spotted black out first.",
        icon: "numeric",
        confirmLabel: "Enter scores",
      });
      return;
    }

    triggerHaptic("light");
    onSave(fixture.id, parsed);
  };

  return (
    <Animated.View
      style={[
        styles.fixtureCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity,
          transform: [{ translateY: shift }],
        },
      ]}
    >
      <View style={styles.fixtureHeadRow}>
        <Text style={[styles.bestOfBadge, { color: colors.textMuted }]}>
          {caption ? `${caption} · ` : ""}BEST OF {fixture.best_of_frames}
        </Text>
        <View
          style={[
            styles.statusPill,
            fixture.status === "completed"
              ? { backgroundColor: colors.surfaceMuted, borderColor: colors.border }
              : isLive
                ? { backgroundColor: colors.primaryStrong, borderColor: colors.primary }
                : { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statusPillText, { color: fixture.status === "completed" ? colors.textMuted : isLive ? colors.onPrimary : colors.textMuted }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={[styles.tie, { borderColor: colors.border }]}>
        {[
          { name: fixture.participant_a, score: fixture.score_a, isBye: isByeA },
          { name: fixture.participant_b, score: fixture.score_b, isBye: isByeB },
        ].map((player, index) => {
          const isWinner = fixture.winner === player.name && !player.isBye;
          return (
            <View
              key={`${fixture.id}-seat-${index}`}
              style={[styles.tieSeat, index === 0 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.tieName,
                  {
                    color: player.isBye || player.name === "TBD" ? colors.textMuted : colors.text,
                    fontWeight: isWinner ? "800" : "600",
                  },
                ]}
              >
                {player.isBye ? "Bye" : player.name === "TBD" ? "To be decided" : player.name}
              </Text>
              {isWinner ? <MaterialCommunityIcons name="check" size={16} color={colors.primary} /> : null}
              <Text style={[styles.tieScore, { color: isWinner ? colors.primary : colors.textMuted }]}>
                {typeof player.score === "number" ? player.score : "-"}
              </Text>
            </View>
          );
        })}
      </View>

      {collapsible && !readOnly ? (
        <Pressable
          style={styles.expandRow}
          onPress={() => setIsExpanded((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={isExpanded ? "Hide the frame scores" : "Edit the frame scores"}
        >
          <Text style={[styles.expandLabel, { color: colors.textMuted }]}>{isExpanded ? "Hide frames" : "Edit frames"}</Text>
          <MaterialCommunityIcons name={isExpanded ? "chevron-up" : "chevron-down"} size={18} color={colors.primary} />
        </Pressable>
      ) : null}

      {isAutoAdvanced ? (
        <Text style={[styles.matchScoreText, { color: colors.textMuted }]}>Bye - through to the next round</Text>
      ) : isExpanded && !readOnly ? (
        <>
          <View style={styles.resultRow}>
            <Text style={[styles.frameLabel, { color: colors.textMuted }]}>Enter frame scores</Text>
          </View>

          <View style={styles.frameList}>
            {frames.map((frame, index) => (
              <View key={`frame-${fixture.id}-${frame.frame_number}`} style={styles.frameRow}>
                <Text style={[styles.frameIndex, { color: colors.textMuted }]}>F{frame.frame_number}</Text>
                <TextInput
                  value={frame.score_a}
                  onChangeText={(value) =>
                    setFrames((prev) => prev.map((item, i) => (i === index ? { ...item, score_a: value } : item)))
                  }
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.scoreInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceMuted }]}
                />
                <Text style={[styles.hyphen, { color: colors.textMuted }]}>-</Text>
                <TextInput
                  value={frame.score_b}
                  onChangeText={(value) =>
                    setFrames((prev) => prev.map((item, i) => (i === index ? { ...item, score_b: value } : item)))
                  }
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.scoreInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceMuted }]}
                />
              </View>
            ))}
          </View>

          <Pressable style={[styles.saveChip, { backgroundColor: colors.primary }]} onPress={saveResult}>
            <Text style={[styles.saveChipText, { color: colors.onPrimary }]}>Save Frames</Text>
          </Pressable>

        </>
      ) : null}

      {fixture.score_a !== undefined && fixture.score_b !== undefined ? (
        <Text style={[styles.matchScoreText, { color: colors.textMuted }]}>Scoreline: {fixture.score_a} - {fixture.score_b}</Text>
      ) : null}

      {fixture.winner && ((fixture.score_a ?? 0) >= requiredFrameWins || (fixture.score_b ?? 0) >= requiredFrameWins) ? (
        <Text style={[styles.winnerText, { color: colors.primary }]}>Winner: {fixture.winner}</Text>
      ) : null}
    </Animated.View>
  );
};

export const TournamentDetailScreen = () => {
  const navigation = useNavigation<NavigationProp<MatchesStackParamList>>();
  const route = useRoute<RouteProp<MatchesStackParamList, "TournamentDetail">>();
  const { tournamentId } = route.params;
  const { colors } = useAppTheme();
  const dialog = useDialog();
  const { getTournamentById, updateFixtureResult, deleteTournament } = useTournamentsStore();
  const tournament = getTournamentById(tournamentId);
  const me = useAuthStore((state) => state.user?.id ?? null);
  const profiles = useOrganisers([tournament]);
  const [showChampionModal, setShowChampionModal] = useState(false);
  const [showActionsModal, setShowActionsModal] = useState(false);
  const [collapsedKnockoutRounds, setCollapsedKnockoutRounds] = useState<Record<number, boolean>>({});
  const heroProgressAnim = useRef(new Animated.Value(0)).current;
  const previousCompletedRef = useRef(tournament?.status === "completed");

  const roundLabel = (round: number, totalRounds: number) => {
    if (round === totalRounds) return "Final";
    if (round === totalRounds - 1) return "Semi Final";
    if (round === totalRounds - 2) return "Quarter Final";
    return `Round ${round}`;
  };

  const rounds = useMemo(() => {
    if (!tournament) return [];
    const map = new Map<number, TournamentFixture[]>();
    tournament.fixtures.forEach((fixture) => {
      const list = map.get(fixture.round_number) ?? [];
      list.push(fixture);
      map.set(fixture.round_number, list);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([round, fixtures]) => ({ round, fixtures }));
  }, [tournament]);

  const bracketRounds = useMemo(
    () => (tournament && tournament.tournament_type === "knockout" ? buildBracketRounds(tournament.fixtures) : []),
    [tournament]
  );

  const completion = useMemo(() => {
    if (!tournament) return { completed: false, champion: null as string | null, done: 0, total: 0 };

    const done = tournament.fixtures.filter((fixture) => fixture.status === "completed").length;
    const total = tournament.fixtures.length;

    const finalRound = Math.max(...tournament.fixtures.map((fixture) => fixture.round_number), 1);
    const finalFixture = tournament.fixtures.find((fixture) => fixture.round_number === finalRound);
    const champion = finalFixture?.status === "completed" ? finalFixture.winner ?? null : null;
    return { completed: !!champion, champion, done, total };
  }, [tournament]);

  const progressRatio = completion.total > 0 ? completion.done / completion.total : 0;

  const stageLabel = useMemo(() => {
    if (!tournament) return "";
    if (completion.completed) return "Complete";

    const nextRound = rounds.find((round) => round.fixtures.some((fixture) => fixture.status !== "completed"));
    if (!nextRound) return "Round 1";

    // Short forms, because the hero gives this one line and "Quarter-finals" was clipped.
    const remaining = rounds.length - rounds.indexOf(nextRound);
    if (remaining === 1) return "Final";
    if (remaining === 2) return "Semis";
    if (remaining === 3) return "Quarters";
    return `Round ${nextRound.round}`;
  }, [completion.completed, rounds, tournament]);

  const heroDisplayName = useMemo(() => {
    const trimmed = tournament?.name?.trim() ?? "";
    if (!trimmed) return "🏆 Tournament";
    const emojiOnly = /^[^A-Za-z0-9]+$/u.test(trimmed);
    if (emojiOnly) return `${trimmed} Tournament`;
    return trimmed;
  }, [tournament?.name]);

  // Opened from a notification before it has loaded: fetch it once.
  const hydrate = useTournamentsStore((state) => state.hydrateTournamentsForUser);
  const [looking, setLooking] = useState(false);
  const missing = !tournament;
  useEffect(() => {
    if (!missing || !me) return;
    setLooking(true);
    hydrate(me)
      .catch(() => undefined)
      .finally(() => setLooking(false));
  }, [missing, me, hydrate]);

  useEffect(() => {
    if (tournament?.tournament_type === "league") navigation.dispatch(StackActions.replace("LeagueDetail", { tournamentId }));
  }, [navigation, tournament?.tournament_type, tournamentId]);

  useEffect(() => {
    Animated.timing(heroProgressAnim, {
      toValue: progressRatio,
      duration: 450,
      useNativeDriver: false,
    }).start();
  }, [heroProgressAnim, progressRatio]);

  useEffect(() => {
    if (!previousCompletedRef.current && completion.completed) {
      setShowChampionModal(true);
      triggerHaptic("success");
      previousCompletedRef.current = true;
    }

    previousCompletedRef.current = completion.completed;
    return undefined;
  }, [completion.completed]);

  if (!tournament) {
    return (
      <View style={[styles.emptyWrap, { backgroundColor: colors.background }]}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {looking ? "Loading the tournament…" : "This tournament has been deleted, or you are no longer in it."}
        </Text>
      </View>
    );
  }
  // Leagues have their own page; this one draws knockouts.
  if (tournament.tournament_type === "league") return null;

  // Someone else's tournament the player is in: to follow, not to change.
  const followed = isFollowed(tournament, me);
  const organiser = followed && tournament.owner_id ? profiles[tournament.owner_id] : undefined;

  const handleFreshStart = () => {
    if (tournament.tournament_type === "knockout") {
      dialog.choose({
        title: "Start again with the same field?",
        message: "The same players go back in the hat for a new round one. How should the fixtures be drawn?",
        icon: "shuffle-variant",
        confirmLabel: "Draw at random",
        secondaryLabel: "Pair them myself",
        cancelLabel: "Not now",
        onConfirm: () => {
          navigation.navigate("NewTournament", {
            prefill: {
              name: tournament.name,
              participants: tournament.participants,
              tournamentType: tournament.tournament_type,
              entryMode: tournament.entry_mode,
              pairingMode: "random",
              bestOfFrames: tournament.best_of_frames,
              previousChampion: completion.champion ?? undefined,
              participantIds: tournament.participant_ids,
              autoRunDraw: true,
            },
          });
        },
        onSecondary: () => {
          navigation.navigate("NewTournament", {
            prefill: {
              name: tournament.name,
              participants: tournament.participants,
              tournamentType: tournament.tournament_type,
              entryMode: tournament.entry_mode,
              pairingMode: "manual",
              bestOfFrames: tournament.best_of_frames,
              previousChampion: completion.champion ?? undefined,
              participantIds: tournament.participant_ids,
            },
          });
        },
      });
    }
  };

  /**
   * The store puts the result on screen at once and, if it cannot reach Supabase, parks it in
   * the outbox. The banner below the hero is what tells the player it is still waiting.
   */
  const saveFixtureResult = (fixtureId: string, frameScores: TournamentFrameScore[]) => {
    void updateFixtureResult(tournament.id, fixtureId, { frameScores });
  };

  const handleDeleteTournament = () => {
    dialog.confirm({
      title: "Delete this tournament?",
      message: "The draw, every fixture and all the frame scores go with it. This cannot be undone.",
      tone: "danger",
      icon: "trash-can-outline",
      confirmLabel: "Delete tournament",
      cancelLabel: "Keep it",
      onConfirm: async () => {
        try {
          await deleteTournament(tournament.id);
          navigation.goBack();
        } catch {
          dialog.alert({
            title: "Could not delete the tournament",
            message: "It is still here. Check your connection and try again.",
            tone: "danger",
            icon: "wifi-off",
          });
        }
      },
    });
  };

  const realPlayerCount = tournament.participants.filter((item) => !/^BYE\b/i.test(item)).length;

  const openHeroActions = () => {
    setShowActionsModal(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroTitleWrap}>
            <Text style={[styles.heroKicker, { color: colors.textMuted }]}>
              {tournament.tournament_type === "knockout" ? "KNOCKOUT" : "LEAGUE"} · {tournament.entry_mode.toUpperCase()}
            </Text>
            <Text style={[styles.heroTitle, { color: colors.text }]} numberOfLines={2}>
              {heroDisplayName}
            </Text>
          </View>

          {followed ? null : (
            <Pressable
              style={[styles.iconAction, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
              onPress={openHeroActions}
              accessibilityRole="button"
              accessibilityLabel="Tournament options"
            >
              <MaterialCommunityIcons name="dots-horizontal" size={20} color={colors.text} />
            </Pressable>
          )}
        </View>
        {followed ? (
          <Text style={[styles.heroFootnote, { color: colors.textMuted }]}>
            Run by {organiser ? nameOf(organiser) : "another player"}. You can follow it here; they enter the results.
          </Text>
        ) : null}

        <View style={styles.heroFactsRow}>
          <View style={styles.heroFact}>
            <Text style={[styles.heroFactValue, { color: colors.text }]}>{realPlayerCount}</Text>
            <Text style={[styles.heroFactLabel, { color: colors.textMuted }]}>Players</Text>
          </View>
          <View style={[styles.heroFactDivider, { backgroundColor: colors.border }]} />
          <View style={styles.heroFact}>
            <Text style={[styles.heroFactValue, { color: colors.text }]}>{tournament.best_of_frames}</Text>
            <Text style={[styles.heroFactLabel, { color: colors.textMuted }]}>Best of</Text>
          </View>
          <View style={[styles.heroFactDivider, { backgroundColor: colors.border }]} />
          <View style={styles.heroFact}>
            <Text style={[styles.heroFactValue, { color: colors.text }]} numberOfLines={1}>{stageLabel}</Text>
            <Text style={[styles.heroFactLabel, { color: colors.textMuted }]}>
              {tournament.tournament_type === "knockout" ? "Stage" : "Meetings"}
            </Text>
          </View>
        </View>

        <View style={styles.heroProgressRow}>
          <View style={[styles.heroProgressTrack, { backgroundColor: colors.surfaceMuted }]}>
            <Animated.View
              style={[
                styles.heroProgressFill,
                {
                  width: heroProgressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                  backgroundColor: completion.completed ? colors.accent : colors.primary,
                },
              ]}
            />
          </View>
          <Text style={[styles.heroProgressText, { color: colors.textMuted }]}>
            {completion.done} of {completion.total} played
          </Text>
        </View>

        <View style={styles.syncBannerWrap}>
          <SyncBanner scope="tournaments" noun="result" />
        </View>

        {completion.champion ? (
          <View style={[styles.championBanner, { backgroundColor: colors.accentWash, borderColor: colors.accent }]}>
            <MaterialCommunityIcons name="trophy" size={18} color={colors.accent} />
            <Text style={[styles.championBannerText, { color: colors.text }]}>
              {completion.champion} wins {tournament.name}
            </Text>
          </View>
        ) : null}

        {tournament.previous_champion ? (
          <Text style={[styles.heroFootnote, { color: colors.textMuted }]}>
            Previous champion: {tournament.previous_champion}
          </Text>
        ) : null}
      </View>

      {tournament.tournament_type === "knockout" ? (
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}> 
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Bracket</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.bracketRow}>
              {bracketRounds.map((round) => (
                <View key={round.title} style={styles.bracketColumn}>
                  <Text style={[styles.bracketTitle, { color: colors.textMuted }]}>{round.title.toUpperCase()}</Text>

                  {round.ties.map((tie) => {
                    if (tie.isEmpty) {
                      return (
                        <View
                          key={tie.id}
                          style={[styles.bracketTie, { borderColor: colors.border, backgroundColor: colors.surfaceMuted, opacity: 0.5 }]}
                        >
                          <Text style={[styles.bracketEmpty, { color: colors.textMuted }]}>No tie</Text>
                        </View>
                      );
                    }

                    return (
                      <View
                        key={tie.id}
                        style={[
                          styles.bracketTie,
                          {
                            borderColor: tie.status === "completed" ? colors.border : colors.borderStrong,
                            backgroundColor: colors.surface,
                          },
                        ]}
                      >
                        {[tie.a, tie.b].map((player, seatIndex) => (
                          <View
                            key={`${tie.id}-${seatIndex}`}
                            style={[
                              styles.bracketSeat,
                              seatIndex === 0 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null,
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.bracketSeatName,
                                {
                                  color: player.isPending || !player.name ? colors.textMuted : colors.text,
                                  fontWeight: player.isWinner ? "800" : "600",
                                },
                              ]}
                            >
                              {player.name ?? (player.isPending ? "To be decided" : "Bye")}
                            </Text>
                            {typeof player.score === "number" ? (
                              <Text
                                style={[
                                  styles.bracketSeatScore,
                                  { color: player.isWinner ? colors.primary : colors.textMuted },
                                ]}
                              >
                                {player.score}
                              </Text>
                            ) : null}
                          </View>
                        ))}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {tournament.tournament_type === "knockout"
        ? rounds.map((round, roundIndex) => (
          <View key={`round-${round.round}`} style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}> 
              <Pressable
                style={[styles.fixtureCollapseHeader, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
                onPress={() =>
                  setCollapsedKnockoutRounds((prev) => ({
                    ...prev,
                    [round.round]: !prev[round.round],
                  }))
                }
              >
                <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>{roundLabel(round.round, rounds.length)}</Text>
                <Text style={[styles.matchdayCaret, { color: colors.textMuted }]}>{collapsedKnockoutRounds[round.round] ? "▼" : "▲"}</Text>
              </Pressable>
              {!collapsedKnockoutRounds[round.round] ? (
                round.fixtures.length === 0 ? (
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>No matches in this round yet.</Text>
                ) : (
                  round.fixtures
                    .sort((a, b) => a.fixture_index - b.fixture_index)
                    .map((fixture, fixtureIndex) => (
                      <FixtureRow
                        key={fixture.id}
                        fixture={fixture}
                        delay={60 * (fixtureIndex + 1 + roundIndex)}
                        colors={colors}
                        onSave={saveFixtureResult}
                        readOnly={followed}
                      />
                    ))
                )
              ) : null}
            </View>
          ))
        : null}

    </ScrollView>

    <Modal visible={showActionsModal} transparent animationType="slide" onRequestClose={() => setShowActionsModal(false)}>
      <Pressable style={styles.sheetBackdrop} onPress={() => setShowActionsModal(false)} accessibilityLabel="Close options">
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => null}
          accessibilityViewIsModal
        >
          <View style={[styles.sheetGrabber, { backgroundColor: colors.border }]} />
          <Text style={[styles.sheetTitle, { color: colors.text }]}>{tournament.name}</Text>
          <Text style={[styles.sheetSubtitle, { color: colors.textMuted }]}>
            {realPlayerCount} players · {completion.done} of {completion.total} played
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.sheetItem,
              { borderColor: colors.border, backgroundColor: pressed ? colors.surfaceMuted : "transparent" },
            ]}
            onPress={() => {
              setShowActionsModal(false);
              handleFreshStart();
            }}
            accessibilityRole="button"
            accessibilityLabel="Start the same field again"
          >
            <MaterialCommunityIcons name="restart" size={20} color={colors.text} />
            <View style={styles.sheetItemText}>
              <Text style={[styles.sheetItemTitle, { color: colors.text }]}>Start again</Text>
              <Text style={[styles.sheetItemMeta, { color: colors.textMuted }]}>Same players, a fresh draw</Text>
            </View>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.sheetItem,
              { borderColor: colors.border, backgroundColor: pressed ? colors.surfaceMuted : "transparent" },
            ]}
            onPress={() => {
              setShowActionsModal(false);
              handleDeleteTournament();
            }}
            accessibilityRole="button"
            accessibilityLabel="Delete this tournament"
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
            <View style={styles.sheetItemText}>
              <Text style={[styles.sheetItemTitle, { color: colors.danger }]}>Delete tournament</Text>
              <Text style={[styles.sheetItemMeta, { color: colors.textMuted }]}>The bracket and every result go with it</Text>
            </View>
          </Pressable>

          <Pressable onPress={() => setShowActionsModal(false)} style={styles.sheetCancel} accessibilityRole="button">
            <Text style={[styles.sheetCancelText, { color: colors.textMuted }]}>Close</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>

    <Modal visible={showChampionModal && !!completion.champion} transparent animationType="fade" onRequestClose={() => setShowChampionModal(false)}>
      <Pressable style={styles.championOverlay} onPress={() => setShowChampionModal(false)} accessibilityLabel="Close">
        <Pressable
          style={[styles.championCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => null}
          accessibilityViewIsModal
        >
          <View style={[styles.championAccentBar, { backgroundColor: colors.accent }]} />

          <View style={styles.championBody}>
            <View style={[styles.championIcon, { backgroundColor: colors.accentWash, borderColor: colors.accent }]}>
              <MaterialCommunityIcons name="trophy" size={28} color={colors.accent} />
            </View>

            <Text style={[styles.championKicker, { color: colors.accent }]}>Champion</Text>
            <Text style={[styles.championName, { color: colors.text }]} numberOfLines={2}>
              {completion.champion}
            </Text>
            <Text style={[styles.championSubtitle, { color: colors.textMuted }]}>
              {tournament.name} is finished, with {completion.done} {completion.done === 1 ? "match" : "matches"} played.
            </Text>

            <Pressable
              onPress={() => {
                setShowChampionModal(false);
                navigation.navigate("NewTournament", {
                  prefill: {
                    name: tournament.name,
                    participants: tournament.participants,
                    tournamentType: tournament.tournament_type,
                    entryMode: tournament.entry_mode,
                    pairingMode: tournament.pairing_mode,
                    bestOfFrames: tournament.best_of_frames,
                    previousChampion: completion.champion ?? undefined,
              participantIds: tournament.participant_ids,
                  },
                });
              }}
              accessibilityRole="button"
              accessibilityLabel="Set up another tournament with the same players"
              style={({ pressed }) => [
                styles.championPrimary,
                { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={[styles.championPrimaryText, { color: colors.onAccent }]}>Play it again</Text>
            </Pressable>

            <Pressable
              onPress={() => setShowChampionModal(false)}
              accessibilityRole="button"
              accessibilityLabel="Look back over the results"
              style={styles.championCancel}
            >
              <Text style={[styles.championCancelText, { color: colors.textMuted }]}>See the results</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 24 },
  hero: { borderRadius: 16, padding: 14, marginBottom: 12 },
  heroTitleWrap: {
    flex: 1,
  },
  iconAction: {
    borderRadius: 999,
    width: 36,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { fontSize: 24, fontWeight: "800" },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.md,
  },
  heroKicker: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  heroFactsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.lg,
  },
  heroFact: {
    flex: 1,
    alignItems: "center",
  },
  heroFactValue: {
    fontSize: 20,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  heroFactLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  heroFactDivider: {
    width: 1,
    height: 28,
  },
  heroProgressText: {
    fontSize: 12,
    marginTop: SPACING.sm,
  },
  championBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  championBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
  heroFootnote: {
    fontSize: 12,
    marginTop: SPACING.md,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: SCRIM,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  sheetGrabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.lg,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  sheetSubtitle: {
    fontSize: 13,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    minHeight: 56,
  },
  sheetItemText: {
    flex: 1,
  },
  sheetItemTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  sheetItemMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  sheetCancel: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xs,
  },
  sheetCancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
  heroProgressRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroProgressTrack: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  heroProgressFill: {
    height: "100%",
    borderRadius: 999,
  },
  section: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 8 },
  tie: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: "hidden",
    marginTop: SPACING.md,
  },
  tieSeat: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  tieName: {
    flex: 1,
    fontSize: 15,
  },
  tieScore: {
    fontSize: 16,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    minWidth: 20,
    textAlign: "right",
  },
  fixtureHeadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bestOfBadge: {
    flexShrink: 1,
    marginRight: SPACING.sm,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fixtureCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  expandRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  expandLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  resultRow: { marginTop: 8 },
  frameLabel: { fontSize: 12, fontWeight: "700" },
  frameList: { marginTop: 8, gap: 6 },
  frameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  frameIndex: { width: 26, fontSize: 11, fontWeight: "700" },
  scoreInput: {
    width: 58,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 8,
    textAlign: "center",
    fontWeight: "700",
  },
  hyphen: { fontWeight: "700" },
  saveChip: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, alignSelf: "flex-start" },
  saveChipText: { fontSize: 12, fontWeight: "700" },
  matchScoreText: { marginTop: 8, fontSize: 12, fontWeight: "700" },
  winnerText: { marginTop: 8, fontSize: 12, fontWeight: "700" },
  bracketRow: { flexDirection: "row", gap: 12, paddingBottom: 4 },
  bracketColumn: { width: 176, justifyContent: "space-around" },
  bracketTitle: { fontSize: 10, fontWeight: "800", letterSpacing: 1, marginBottom: 8 },
  bracketTie: {
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 10,
    overflow: "hidden",
  },
  bracketSeat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 8,
  },
  bracketSeatName: { fontSize: 13, flexShrink: 1 },
  bracketSeatScore: { fontSize: 13, fontWeight: "800", fontVariant: ["tabular-nums"] },
  bracketEmpty: { fontSize: 12, fontStyle: "italic" },
  fixtureCollapseHeader: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  matchdayCaret: {
    fontSize: 12,
    fontWeight: "800",
  },
  syncBannerWrap: {
    marginTop: SPACING.md,
  },
  championOverlay: {
    flex: 1,
    backgroundColor: SCRIM,
    justifyContent: "center",
    paddingHorizontal: SPACING.xl,
  },
  championCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  championAccentBar: {
    height: 4,
  },
  championBody: {
    padding: SPACING.xl,
    alignItems: "center",
  },
  championIcon: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
  },
  championKicker: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  championName: {
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginTop: SPACING.xs,
  },
  championSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: SPACING.sm,
  },
  championPrimary: {
    alignSelf: "stretch",
    minHeight: 48,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xl,
  },
  championPrimaryText: {
    fontSize: 15,
    fontWeight: "800",
  },
  championCancel: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xs,
  },
  championCancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14 },
});
