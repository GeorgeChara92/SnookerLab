/**
 * What makes a league a league: how a fixture's frames add up to a result, when each match week
 * is due, and the breaks made along the way. Pure, so the rules are tested rather than tapped.
 */
import type { LeagueMatchLength, TournamentFixture, TournamentFrameScore } from "../../types";
import { addDays, parseDateKey, toLocalDateKey } from "../../utils/date";

export { MAX_BREAK, parseBreak } from "../matches/breaks";

export type FixtureScore = {
  /** Frames won by each side, counting only the frames that are kept. */
  a: number;
  b: number;
  /** The frames that count: none after a best-of match is won, none past the match length. */
  frames: TournamentFrameScore[];
  complete: boolean;
  /** Null while unfinished, and for a drawn "play every frame" match. */
  winner: "a" | "b" | null;
};

/**
 * A fixture's result from its frames. "best_of" ends as soon as someone has won the majority
 * (frames entered after that are dropped); "fixed" is only finished once every frame is in, and
 * can finish level.
 */
export const fixtureScore = (
  entered: TournamentFrameScore[],
  framesInMatch: number,
  length: LeagueMatchLength = "best_of"
): FixtureScore => {
  const total = Math.max(1, framesInMatch);
  const needed = Math.floor(total / 2) + 1;
  const frames: TournamentFrameScore[] = [];
  let a = 0;
  let b = 0;

  for (const frame of [...entered].sort((x, y) => x.frame_number - y.frame_number)) {
    if (frame.winner !== "a" && frame.winner !== "b") continue;
    if (frames.length >= total) break;
    if (length === "best_of" && (a >= needed || b >= needed)) break;
    frames.push(frame);
    if (frame.winner === "a") a += 1;
    else b += 1;
  }

  const complete = length === "best_of" ? a >= needed || b >= needed : frames.length >= total;
  const winner = !complete || a === b ? null : a > b ? "a" : "b";
  return { a, b, frames, complete, winner };
};

/** The date match week `round` is due, or null for a league without dates. */
export const weekDate = (startDate: string | undefined, daysBetween: number | undefined, round: number) => {
  if (!startDate || !daysBetween) return null;
  return toLocalDateKey(addDays(parseDateKey(startDate), (Math.max(1, round) - 1) * daysBetween));
};

export type LeagueWeek = { round: number; date: string | null; fixtures: TournamentFixture[] };

/** Fixtures grouped into match weeks, in order, each with its date when the league has them. */
export const leagueWeeks = (
  fixtures: TournamentFixture[],
  startDate?: string,
  daysBetween?: number
): LeagueWeek[] => {
  const byRound = new Map<number, TournamentFixture[]>();
  fixtures.forEach((fixture) => {
    const list = byRound.get(fixture.round_number) ?? [];
    list.push(fixture);
    byRound.set(fixture.round_number, list);
  });
  return Array.from(byRound.entries())
    .sort((x, y) => x[0] - y[0])
    .map(([round, list]) => ({
      round,
      date: weekDate(startDate, daysBetween, round),
      fixtures: [...list].sort((x, y) => x.fixture_index - y.fixture_index),
    }));
};

/**
 * The week to open the fixtures on: the first with a match still to play. A league that is all
 * played opens on its last week.
 */
export const currentWeek = (weeks: LeagueWeek[]): number | null => {
  if (!weeks.length) return null;
  return (weeks.find((week) => week.fixtures.some((fixture) => fixture.status !== "completed")) ?? weeks[weeks.length - 1])
    .round;
};

export type LeagueBreak = { player: string; points: number; opponent: string; round: number; fixtureId: string };

/** Every high break entered in the league, biggest first. */
export const leagueBreaks = (fixtures: TournamentFixture[]): LeagueBreak[] =>
  fixtures
    .flatMap((fixture) => [
      ...(fixture.high_break_a
        ? [
            {
              player: fixture.participant_a,
              points: fixture.high_break_a,
              opponent: fixture.participant_b,
              round: fixture.round_number,
              fixtureId: fixture.id,
            },
          ]
        : []),
      ...(fixture.high_break_b
        ? [
            {
              player: fixture.participant_b,
              points: fixture.high_break_b,
              opponent: fixture.participant_a,
              round: fixture.round_number,
              fixtureId: fixture.id,
            },
          ]
        : []),
    ])
    .sort((x, y) => y.points - x.points || x.round - y.round || x.player.localeCompare(y.player));

/** "Club League · Winter 2026", or just the name. */
export const leagueTitle = (name: string, season?: string) =>
  season?.trim() ? `${name.trim()} · ${season.trim()}` : name.trim();

/**
 * How many match weeks a league takes: everyone plays once a week, so an even field needs one
 * week fewer than it has players, and an odd field one week per player (someone sits each out).
 */
export const leagueWeekCount = (playerCount: number, meetings = 1) => {
  if (playerCount < 2) return 0;
  return (playerCount % 2 === 0 ? playerCount - 1 : playerCount) * Math.max(1, meetings);
};

/**
 * The name a person on Snookered goes into a league or tournament under: their own, or - when that
 * is already taken - with their @handle, then a number, so every entry in the table is different.
 */
export const entryNameFor = (own: string, handle: string | null | undefined, taken: string[]) => {
  const clash = (candidate: string) => taken.some((item) => item.toLowerCase() === candidate.toLowerCase());
  if (!clash(own)) return own;
  const handled = handle ? `${own} (@${handle})` : own;
  let candidate = handled;
  for (let n = 2; clash(candidate); n += 1) candidate = `${handled} ${n}`;
  return candidate;
};

/** Many people at once (a coaching group): each with an entry name, in order, none repeated. */
export const entriesFor = (
  people: Array<{ id: string; name: string; handle?: string | null }>,
  existing: { names: string[]; ids: Record<string, string> } = { names: [], ids: {} }
) => {
  const names = [...existing.names];
  const ids = { ...existing.ids };
  people.forEach((person) => {
    if (Object.values(ids).includes(person.id)) return;
    const entry = entryNameFor(person.name, person.handle, names);
    names.push(entry);
    ids[entry] = person.id;
  });
  return { names, ids };
};
