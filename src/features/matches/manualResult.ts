/**
 * A result typed in after the match: the frames each player won, and optionally the score of each
 * frame. When frame scores are given they decide the match score, so the two can never disagree.
 * Pure, for testing.
 */
import type { MatchResult } from "../../types";

export type FrameRow = { user: string; opponent: string };

export type TypedFrame = { frame_number: number; user_score: number; opponent_score: number; winner: "user" | "opponent" };

export type ManualResult = {
  userFrames: number;
  opponentFrames: number;
  result: MatchResult;
  /** Frame scores to save, numbered in order. Empty when none were entered. */
  frames: TypedFrame[];
  /** Frames (1-based, as shown) that cannot be saved: half filled in, or level. */
  problems: Array<{ frame: number; reason: "incomplete" | "level" }>;
  /** True once the match score comes from the frame scores rather than the boxes above them. */
  fromFrames: boolean;
};

const points = (text: string) => {
  const value = parseInt(text.replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(value) ? value : null;
};

export const manualResult = (userText: string, opponentText: string, rows: FrameRow[]): ManualResult => {
  const frames: TypedFrame[] = [];
  const problems: ManualResult["problems"] = [];

  rows.forEach((row, index) => {
    const user = points(row.user);
    const opponent = points(row.opponent);
    if (user === null && opponent === null) return;
    if (user === null || opponent === null) {
      problems.push({ frame: index + 1, reason: "incomplete" });
      return;
    }
    if (user === opponent) {
      problems.push({ frame: index + 1, reason: "level" });
      return;
    }
    frames.push({
      frame_number: frames.length + 1,
      user_score: user,
      opponent_score: opponent,
      winner: user > opponent ? "user" : "opponent",
    });
  });

  const fromFrames = frames.length > 0;
  const userFrames = fromFrames
    ? frames.filter((frame) => frame.winner === "user").length
    : Math.max(0, points(userText) ?? 0);
  const opponentFrames = fromFrames
    ? frames.filter((frame) => frame.winner === "opponent").length
    : Math.max(0, points(opponentText) ?? 0);

  return {
    userFrames,
    opponentFrames,
    result: userFrames > opponentFrames ? "win" : userFrames < opponentFrames ? "loss" : "draw",
    frames,
    problems,
    fromFrames,
  };
};
