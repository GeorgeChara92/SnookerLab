import type { TournamentFixture, TournamentFrameScore } from "../../../types";
import {
  currentWeek,
  entriesFor,
  entryNameFor,
  fixtureScore,
  leagueBreaks,
  leagueTitle,
  leagueWeekCount,
  leagueWeeks,
  parseBreak,
  weekDate,
} from "../league";
import { computeLeagueStandings, describePoints, pointsFor } from "../leagueStandings";
import { buildLeagueSchedule } from "../leagueSchedule";

const frame = (n: number, winner: "a" | "b"): TournamentFrameScore => ({
  frame_number: n,
  score_a: winner === "a" ? 70 : 20,
  score_b: winner === "b" ? 70 : 20,
  winner,
});

const fixture = (over: Partial<TournamentFixture>): TournamentFixture => ({
  id: over.id ?? `${over.participant_a}-${over.participant_b}-${over.round_number ?? 1}`,
  tournament_id: "t",
  round_number: 1,
  fixture_index: 0,
  participant_a: "Ann",
  participant_b: "Bob",
  best_of_frames: 4,
  status: "pending",
  ...over,
});

describe("a fixture's score", () => {
  it("ends a best-of match once someone has the majority", () => {
    const score = fixtureScore([frame(1, "a"), frame(2, "a"), frame(3, "b"), frame(4, "a"), frame(5, "b")], 5);
    expect(score).toMatchObject({ a: 3, b: 1, complete: true, winner: "a" });
    expect(score.frames).toHaveLength(4);
  });

  it("is unfinished until someone has the majority", () => {
    expect(fixtureScore([frame(1, "a"), frame(2, "b")], 5)).toMatchObject({ a: 1, b: 1, complete: false, winner: null });
  });

  it("plays every frame of a fixed-length match, and can be drawn", () => {
    const frames = [frame(1, "a"), frame(2, "a"), frame(3, "b"), frame(4, "b")];
    expect(fixtureScore(frames.slice(0, 3), 4, "fixed")).toMatchObject({ a: 2, b: 1, complete: false });
    expect(fixtureScore(frames, 4, "fixed")).toMatchObject({ a: 2, b: 2, complete: true, winner: null });
  });

  it("keeps playing a fixed-length match after the majority is reached", () => {
    const frames = [frame(1, "a"), frame(2, "a"), frame(3, "a"), frame(4, "b")];
    expect(fixtureScore(frames, 4, "fixed")).toMatchObject({ a: 3, b: 1, complete: true, winner: "a" });
  });

  it("ignores frames past the match length and frames without a winner", () => {
    const level = { frame_number: 2, score_a: 40, score_b: 40, winner: "draw" as const };
    const score = fixtureScore([frame(1, "b"), level, frame(3, "b"), frame(4, "a")], 2, "fixed");
    expect(score).toMatchObject({ a: 0, b: 2, complete: true, winner: "b" });
  });
});

describe("the league table", () => {
  const fixtures = [
    fixture({ participant_a: "Ann", participant_b: "Bob", score_a: 3, score_b: 1, status: "completed" }),
    fixture({ participant_a: "Cat", participant_b: "Ann", score_a: 2, score_b: 2, status: "completed" }),
    fixture({ participant_a: "Bob", participant_b: "Cat", score_a: 4, score_b: 0, status: "completed" }),
  ];

  it("gives 3 for a win and 1 for a draw by default", () => {
    const table = computeLeagueStandings(["Ann", "Bob", "Cat"], fixtures);
    expect(table.map((row) => [row.name, row.pts, row.d])).toEqual([
      ["Ann", 4, 1],
      ["Bob", 3, 0],
      ["Cat", 1, 1],
    ]);
  });

  it("gives a point for every frame won", () => {
    const table = computeLeagueStandings(["Ann", "Bob", "Cat"], fixtures, "frames");
    expect(table.map((row) => [row.name, row.pts])).toEqual([
      ["Ann", 5],
      ["Bob", 5],
      ["Cat", 2],
    ]);
    // Level on points, frame difference (+2 each) and frames won (5 each): Ann won the head-to-head.
    expect(table[0].name).toBe("Ann");
  });
});

describe("custom points", () => {
  const fixtures = [
    fixture({ participant_a: "Ann", participant_b: "Bob", score_a: 3, score_b: 1, status: "completed" }),
    fixture({ participant_a: "Cat", participant_b: "Ann", score_a: 2, score_b: 2, status: "completed" }),
    fixture({ participant_a: "Bob", participant_b: "Cat", score_a: 4, score_b: 0, status: "completed" }),
  ];

  it("adds the organiser's points for results and for frames", () => {
    const custom = { win: 2, draw: 1, loss: 0, frame: 1 };
    const table = computeLeagueStandings(["Ann", "Bob", "Cat"], fixtures, "custom", custom);
    // Ann: W1 D1, 5 frames = 2 + 1 + 5. Bob: W1 L1, 5 frames = 2 + 5. Cat: D1 L1, 2 frames = 1 + 2.
    expect(table.map((row) => [row.name, row.pts])).toEqual([
      ["Ann", 8],
      ["Bob", 7],
      ["Cat", 3],
    ]);
  });

  it("can reward turning up, with points for a loss", () => {
    const table = computeLeagueStandings(["Ann", "Bob", "Cat"], fixtures, "custom", { win: 3, draw: 2, loss: 1, frame: 0 });
    expect(table.map((row) => row.pts)).toEqual([5, 4, 3]);
  });

  it("falls back to 3-1-0 when custom points are missing", () => {
    expect(pointsFor("custom")).toEqual({ win: 3, draw: 1, loss: 0, frame: 0 });
    expect(pointsFor("frames")).toEqual({ win: 0, draw: 0, loss: 0, frame: 1 });
  });

  it("puts a league's points into words", () => {
    expect(describePoints(pointsFor("match"))).toBe("3 for a win, 1 for a draw");
    expect(describePoints(pointsFor("frames"))).toBe("a point for every frame won");
    expect(describePoints({ win: 2, draw: 0, loss: 0, frame: 2 })).toBe("2 for a win, 2 points for every frame won");
  });
});

describe("match weeks", () => {
  it("dates each week from the start, a set number of days apart", () => {
    expect(weekDate("2026-12-01", 7, 1)).toBe("2026-12-01");
    expect(weekDate("2026-12-01", 7, 3)).toBe("2026-12-15");
    expect(weekDate("2026-12-29", 14, 2)).toBe("2027-01-12");
  });

  it("has no dates when the league has none", () => {
    expect(weekDate(undefined, 7, 2)).toBeNull();
    expect(weekDate("2026-12-01", undefined, 2)).toBeNull();
  });

  it("groups fixtures by week and opens on the first with a match to play", () => {
    const weeks = leagueWeeks(
      [
        fixture({ round_number: 2, fixture_index: 1, id: "w2b" }),
        fixture({ round_number: 1, status: "completed", id: "w1" }),
        fixture({ round_number: 2, fixture_index: 0, id: "w2a" }),
      ],
      "2026-12-01",
      7
    );
    expect(weeks.map((week) => [week.round, week.date, week.fixtures.map((item) => item.id)])).toEqual([
      [1, "2026-12-01", ["w1"]],
      [2, "2026-12-08", ["w2a", "w2b"]],
    ]);
    expect(currentWeek(weeks)).toBe(2);
  });

  it("takes one week per round of the schedule", () => {
    expect(leagueWeekCount(6)).toBe(5);
    expect(leagueWeekCount(5)).toBe(5);
    expect(leagueWeekCount(4, 2)).toBe(6);
    expect(leagueWeekCount(1)).toBe(0);
  });

  it("matches the rounds the schedule actually builds", () => {
    const players = ["A", "B", "C", "D", "E", "F", "G"];
    for (let count = 2; count <= players.length; count += 1) {
      for (const meetings of [1, 2]) {
        const rounds = Math.max(...buildLeagueSchedule(players.slice(0, count), meetings).map((tie) => tie.round));
        expect([count, meetings, rounds]).toEqual([count, meetings, leagueWeekCount(count, meetings)]);
      }
    }
  });

  it("opens a finished league on its last week", () => {
    const weeks = leagueWeeks([fixture({ round_number: 1, status: "completed" }), fixture({ round_number: 2, status: "completed" })]);
    expect(currentWeek(weeks)).toBe(2);
    expect(currentWeek([])).toBeNull();
  });
});

describe("league breaks", () => {
  it("lists every break entered, biggest first", () => {
    const breaks = leagueBreaks([
      fixture({ id: "f1", high_break_a: 45, high_break_b: 62, round_number: 1 }),
      fixture({ id: "f2", participant_a: "Cat", participant_b: "Ann", high_break_a: 101, round_number: 2 }),
    ]);
    expect(breaks.map((item) => [item.player, item.points, item.opponent])).toEqual([
      ["Cat", 101, "Ann"],
      ["Bob", 62, "Ann"],
      ["Ann", 45, "Bob"],
    ]);
  });

  it("reads a typed break, capped at the maximum", () => {
    expect(parseBreak("54")).toBe(54);
    expect(parseBreak(" 147 ")).toBe(147);
    expect(parseBreak("999")).toBe(155);
    expect(parseBreak("")).toBeUndefined();
    expect(parseBreak("0")).toBeUndefined();
  });
});

it("titles a league with its season", () => {
  expect(leagueTitle("Club League", "Winter 2026")).toBe("Club League · Winter 2026");
  expect(leagueTitle("Club League ", " ")).toBe("Club League");
});

describe("entry names for people on Snookered", () => {
  it("is their own name when it is free", () => {
    expect(entryNameFor("Sam Lee", "sam", ["Ann"])).toBe("Sam Lee");
  });

  it("adds the handle, then a number, when the name is taken", () => {
    expect(entryNameFor("Sam Lee", "samlee", ["sam lee"])).toBe("Sam Lee (@samlee)");
    expect(entryNameFor("Sam Lee", "samlee", ["Sam Lee", "Sam Lee (@samlee)"])).toBe("Sam Lee (@samlee) 2");
    expect(entryNameFor("Sam Lee", null, ["Sam Lee"])).toBe("Sam Lee 2");
  });

  it("adds a whole group, skipping anyone already in", () => {
    const result = entriesFor(
      [
        { id: "1", name: "Sam" },
        { id: "2", name: "Sam", handle: "sam2" },
        { id: "3", name: "Jo" },
      ],
      { names: ["Jo"], ids: { Jo: "3" } }
    );
    expect(result.names).toEqual(["Jo", "Sam", "Sam (@sam2)"]);
    expect(result.ids).toEqual({ Jo: "3", Sam: "1", "Sam (@sam2)": "2" });
  });
});
