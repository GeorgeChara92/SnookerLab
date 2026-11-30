import { manualResult } from "../manualResult";

describe("a result typed in by hand", () => {
  it("takes the match score from the boxes when no frames are given", () => {
    expect(manualResult("3", "1", [])).toMatchObject({
      userFrames: 3,
      opponentFrames: 1,
      result: "win",
      frames: [],
      fromFrames: false,
    });
  });

  it("works the match score out from the frame scores", () => {
    const result = manualResult("0", "0", [
      { user: "72", opponent: "15" },
      { user: "40", opponent: "66" },
      { user: "81", opponent: "9" },
    ]);
    expect(result).toMatchObject({ userFrames: 2, opponentFrames: 1, result: "win", fromFrames: true });
    expect(result.frames.map((frame) => [frame.frame_number, frame.winner])).toEqual([
      [1, "user"],
      [2, "opponent"],
      [3, "user"],
    ]);
  });

  it("leaves out empty rows and reports half-filled or level frames", () => {
    const result = manualResult("", "", [
      { user: "60", opponent: "" },
      { user: "", opponent: "" },
      { user: "50", opponent: "50" },
      { user: "10", opponent: "70" },
    ]);
    expect(result.problems).toEqual([
      { frame: 1, reason: "incomplete" },
      { frame: 3, reason: "level" },
    ]);
    expect(result.frames).toEqual([{ frame_number: 1, user_score: 10, opponent_score: 70, winner: "opponent" }]);
    expect(result).toMatchObject({ userFrames: 0, opponentFrames: 1, result: "loss" });
  });

  it("is a draw when the frames are level", () => {
    expect(manualResult("2", "2", []).result).toBe("draw");
    expect(manualResult("", "", []).result).toBe("draw");
  });
});
