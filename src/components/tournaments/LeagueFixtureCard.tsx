import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useDialog } from "../ui/DialogProvider";
import { FONTS, HIT_TARGET, RADIUS, SPACING } from "../../constants";
import { fixtureScore, MAX_BREAK, parseBreak } from "../../features/tournaments/league";
import type { LeagueMatchLength, TournamentFixture, TournamentFrameScore } from "../../types";

type FrameInput = { a: string; b: string };

const inputsFor = (fixture: TournamentFixture): FrameInput[] =>
  Array.from({ length: fixture.best_of_frames }, (_, index) => {
    const saved = fixture.frame_scores?.find((frame) => frame.frame_number === index + 1);
    return { a: saved ? String(saved.score_a) : "", b: saved ? String(saved.score_b) : "" };
  });

/**
 * One league match: who plays whom, the score once there is one, and - opened - a frame-by-frame
 * entry with each player's high break. A "best of" match stops counting frames once it is won; a
 * "play every frame" match is finished only when every frame is in, and can be drawn.
 */
export const LeagueFixtureCard = ({
  fixture,
  length,
  onSave,
  renderName,
  readOnly = false,
}: {
  fixture: TournamentFixture;
  /** Someone else's league the player follows: results show, but only the organiser enters them. */
  readOnly?: boolean;
  length: LeagueMatchLength;
  onSave: (frames: TournamentFrameScore[], highBreaks: { a?: number; b?: number }) => void;
  /** Draws a player's name, with their avatar when they are a friend. */
  renderName: (name: string, emphasis: boolean) => React.ReactNode;
}) => {
  const { colors } = useAppTheme();
  const dialog = useDialog();
  const [open, setOpen] = useState(false);
  const [frames, setFrames] = useState<FrameInput[]>(() => inputsFor(fixture));
  const [breakA, setBreakA] = useState(fixture.high_break_a ? String(fixture.high_break_a) : "");
  const [breakB, setBreakB] = useState(fixture.high_break_b ? String(fixture.high_break_b) : "");

  // A result saved elsewhere (or arriving from the server) refreshes what is shown.
  useEffect(() => {
    setFrames(inputsFor(fixture));
    setBreakA(fixture.high_break_a ? String(fixture.high_break_a) : "");
    setBreakB(fixture.high_break_b ? String(fixture.high_break_b) : "");
  }, [fixture]);

  const played = fixture.status === "completed";
  const started = (fixture.frame_scores?.length ?? 0) > 0;
  const drawn = played && fixture.score_a === fixture.score_b;
  const aWon = played && (fixture.score_a ?? 0) > (fixture.score_b ?? 0);
  const bWon = played && (fixture.score_b ?? 0) > (fixture.score_a ?? 0);

  const save = () => {
    const entered: TournamentFrameScore[] = [];
    for (const [index, frame] of frames.entries()) {
      if (!frame.a.trim() && !frame.b.trim()) continue;
      const a = Number(frame.a);
      const b = Number(frame.b);
      if (!frame.a.trim() || !frame.b.trim() || !Number.isFinite(a) || !Number.isFinite(b)) {
        dialog.alert({
          title: `Check frame ${index + 1}`,
          message: "Enter both players' points, or clear the frame.",
          icon: "numeric",
          confirmLabel: "OK",
        });
        return;
      }
      if (a === b) {
        dialog.alert({
          title: `Frame ${index + 1} is level`,
          message: "A frame cannot finish level. Enter the score after the re-spotted black.",
          icon: "numeric",
          confirmLabel: "OK",
        });
        return;
      }
      entered.push({ frame_number: entered.length + 1, score_a: a, score_b: b, winner: a > b ? "a" : "b" });
    }
    const highBreaks = { a: parseBreak(breakA), b: parseBreak(breakB) };
    if (!entered.length && !highBreaks.a && !highBreaks.b && !started) {
      dialog.alert({
        title: "Nothing to save yet",
        message: "Enter the score of at least one frame.",
        icon: "numeric",
        confirmLabel: "OK",
      });
      return;
    }
    const score = fixtureScore(entered, fixture.best_of_frames, length);
    onSave(entered, highBreaks);
    if (score.complete) setOpen(false);
  };

  const status = played
    ? drawn
      ? "Drawn"
      : "Played"
    : started
      ? `${fixture.score_a ?? 0}-${fixture.score_b ?? 0} so far`
      : "To play";

  const seat = (name: string, score: number | undefined, won: boolean, first: boolean) => (
    <View style={[styles.seat, first ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border } : null]}>
      <View style={styles.seatName}>{renderName(name, won)}</View>
      {won ? <MaterialCommunityIcons name="check" size={16} color={colors.primary} /> : null}
      <Text style={[styles.seatScore, { color: won ? colors.primary : played || started ? colors.text : colors.textMuted }]}>
        {played || started ? (score ?? 0) : "–"}
      </Text>
    </View>
  );

  const inputStyle = [
    styles.input,
    { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceMuted },
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        onPress={readOnly ? undefined : () => setOpen((value) => !value)}
        disabled={readOnly}
        accessibilityRole={readOnly ? "text" : "button"}
        accessibilityState={readOnly ? undefined : { expanded: open }}
        accessibilityLabel={`${fixture.participant_a} v ${fixture.participant_b}, ${status}${readOnly ? "" : `. ${open ? "Close" : played ? "Edit the result" : "Enter the result"}`}`}
      >
        {seat(fixture.participant_a, fixture.score_a, aWon, true)}
        {seat(fixture.participant_b, fixture.score_b, bWon, false)}
        <View style={styles.footer}>
          <Text style={[styles.status, { color: played ? colors.textMuted : colors.primary }]}>{status.toUpperCase()}</Text>
          {fixture.high_break_a || fixture.high_break_b ? (
            <Text style={[styles.breaks, { color: colors.textMuted }]} numberOfLines={1}>
              High breaks {fixture.high_break_a ?? "–"} · {fixture.high_break_b ?? "–"}
            </Text>
          ) : null}
          <View style={styles.flex} />
          {readOnly ? null : (
            <>
              <Text style={[styles.action, { color: colors.primary }]}>{open ? "Close" : played ? "Edit" : "Enter result"}</Text>
              <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.primary} />
            </>
          )}
        </View>
      </Pressable>

      {open && !readOnly ? (
        <View style={[styles.entry, { borderTopColor: colors.border }]}>
          <View style={styles.entryHead}>
            <Text style={[styles.entryFrame, { color: colors.textMuted }]} />
            <Text style={[styles.entryName, { color: colors.textMuted }]} numberOfLines={1}>
              {fixture.participant_a}
            </Text>
            <Text style={[styles.entryName, { color: colors.textMuted }]} numberOfLines={1}>
              {fixture.participant_b}
            </Text>
          </View>
          {frames.map((frame, index) => (
            <View key={index} style={styles.entryRow}>
              <Text style={[styles.entryFrame, { color: colors.textMuted }]}>Frame {index + 1}</Text>
              <TextInput
                value={frame.a}
                onChangeText={(value) => setFrames((list) => list.map((item, i) => (i === index ? { ...item, a: value } : item)))}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${fixture.participant_a}'s points in frame ${index + 1}`}
                style={inputStyle}
              />
              <TextInput
                value={frame.b}
                onChangeText={(value) => setFrames((list) => list.map((item, i) => (i === index ? { ...item, b: value } : item)))}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${fixture.participant_b}'s points in frame ${index + 1}`}
                style={inputStyle}
              />
            </View>
          ))}
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            {length === "best_of"
              ? `Best of ${fixture.best_of_frames}: leave the frames that were not needed empty.`
              : `All ${fixture.best_of_frames} frames are played. Save part of a match and finish it later.`}
          </Text>

          <View style={[styles.entryRow, { marginTop: SPACING.sm }]}>
            <Text style={[styles.entryFrame, { color: colors.textMuted }]}>High break</Text>
            <TextInput
              value={breakA}
              onChangeText={setBreakA}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="–"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={`${fixture.participant_a}'s highest break`}
              style={inputStyle}
            />
            <TextInput
              value={breakB}
              onChangeText={setBreakB}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="–"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={`${fixture.participant_b}'s highest break`}
              style={inputStyle}
            />
          </View>
          <Text style={[styles.hint, { color: colors.textMuted }]}>Optional, up to {MAX_BREAK}. Shown in the league&apos;s breaks.</Text>

          <Pressable
            onPress={save}
            accessibilityRole="button"
            style={({ pressed }) => [styles.save, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          >
            <Text style={[styles.saveText, { color: colors.onPrimary }]}>Save result</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingTop: 4, paddingBottom: SPACING.sm },
  seat: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: HIT_TARGET },
  seatName: { flex: 1, minWidth: 0 },
  seatScore: { fontFamily: FONTS.boardHeavy, fontSize: 22, minWidth: 24, textAlign: "right" },
  footer: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingTop: 6, minHeight: 32 },
  status: { fontFamily: FONTS.boardLabel, fontSize: 12, letterSpacing: 1 },
  breaks: { fontSize: 12, flexShrink: 1 },
  action: { fontSize: 13, fontWeight: "800" },
  entry: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: SPACING.sm, paddingTop: SPACING.sm, gap: 6 },
  entryHead: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  entryRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  entryFrame: { width: 78, fontSize: 13, fontWeight: "700" },
  entryName: { flex: 1, minWidth: 0, fontSize: 12, fontWeight: "700", textAlign: "center" },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  hint: { fontSize: 12, lineHeight: 17 },
  save: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: HIT_TARGET,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
  },
  saveText: { fontSize: 15, fontWeight: "800" },
});
