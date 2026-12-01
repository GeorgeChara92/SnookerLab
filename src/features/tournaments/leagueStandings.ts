import type { LeaguePoints, LeagueScoring, TournamentFixture } from "../../types";

export const LEAGUE_POINTS = { win: 3, draw: 1, loss: 0 } as const;

/** What each result is worth under a league's scoring. */
export const pointsFor = (scoring: LeagueScoring = "match", custom?: LeaguePoints): LeaguePoints => {
  if (scoring === "frames") return { win: 0, draw: 0, loss: 0, frame: 1 };
  if (scoring === "custom" && custom) return custom;
  return { ...LEAGUE_POINTS, frame: 0 };
};

/** "3 for a win, 1 for a draw", "a point a frame", "2 for a win, 1 a frame": a league's points in words. */
export const describePoints = (points: LeaguePoints) => {
  const parts = [
    points.win ? `${points.win} for a win` : null,
    points.draw ? `${points.draw} for a draw` : null,
    points.loss ? `${points.loss} for a loss` : null,
    points.frame ? `${points.frame === 1 ? "a point" : `${points.frame} points`} for every frame won` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "No points";
};

export type LeagueStandingRow = {
  name: string;
  p: number;
  w: number;
  d: number;
  l: number;
  /** Frames won */
  f: number;
  /** Frames against */
  a: number;
  pts: number;
};

/**
 * League table. With "match" scoring (the default, and every league made before scoring could be
 * chosen) a match won is 3 points and a draw 1; with "frames" every frame won is a point; "custom"
 * uses the organiser's own points for a win, draw, loss and each frame. Ties are broken by frame
 * difference, then frames won, then the head-to-head result, then name.
 */
export const computeLeagueStandings = (
  participants: string[],
  fixtures: TournamentFixture[],
  scoring: LeagueScoring = "match",
  custom?: LeaguePoints
): LeagueStandingRow[] => {
  const points = pointsFor(scoring, custom);
  const table = new Map<string, LeagueStandingRow>();
  participants.forEach((name) => table.set(name, { name, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 }));

  const headToHead = new Map<string, string>();
  const pairKey = (x: string, y: string) => [x, y].sort().join("\u0000");

  fixtures.forEach((fixture) => {
    if (fixture.status !== "completed" || fixture.score_a === undefined || fixture.score_b === undefined) return;

    const a = table.get(fixture.participant_a);
    const b = table.get(fixture.participant_b);
    if (!a || !b) return;

    a.p += 1;
    b.p += 1;
    a.f += fixture.score_a;
    a.a += fixture.score_b;
    b.f += fixture.score_b;
    b.a += fixture.score_a;

    if (fixture.score_a > fixture.score_b) {
      a.w += 1;
      b.l += 1;
      headToHead.set(pairKey(a.name, b.name), a.name);
    } else if (fixture.score_a < fixture.score_b) {
      b.w += 1;
      a.l += 1;
      headToHead.set(pairKey(a.name, b.name), b.name);
    } else {
      a.d += 1;
      b.d += 1;
    }
  });

  table.forEach((row) => {
    row.pts = row.w * points.win + row.d * points.draw + row.l * points.loss + row.f * points.frame;
  });

  return Array.from(table.values()).sort((x, y) => {
    if (y.pts !== x.pts) return y.pts - x.pts;
    const diff = y.f - y.a - (x.f - x.a);
    if (diff !== 0) return diff;
    if (y.f !== x.f) return y.f - x.f;
    const h2hWinner = headToHead.get(pairKey(x.name, y.name));
    if (h2hWinner === x.name) return -1;
    if (h2hWinner === y.name) return 1;
    return x.name.localeCompare(y.name);
  });
};
