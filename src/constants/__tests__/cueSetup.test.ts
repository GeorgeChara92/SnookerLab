import { buildCuePreferenceValue, getCuePreferenceLabel, parseCuePreferenceValue } from "../profileOptions";

describe("a player's cue", () => {
  it("saves nothing when nothing was chosen", () => {
    expect(buildCuePreferenceValue({})).toBe("");
    expect(parseCuePreferenceValue("")).toEqual({});
    expect(getCuePreferenceLabel("")).toBe("Not set");
  });

  it("keeps only the parts that were chosen", () => {
    const value = buildCuePreferenceValue({ lengthIn: "57.5", tipMm: "9.5" });
    expect(value).toBe("len:57.5|tip:9.5");
    expect(parseCuePreferenceValue(value)).toEqual({ lengthIn: "57.5", tipMm: "9.5" });
    expect(getCuePreferenceLabel(value)).toBe("57.5 in • 9.5 mm");
  });

  it("reads a full cue saved before parts were optional", () => {
    const value = "len:58|fer:brass|tip:10|wt:18";
    expect(getCuePreferenceLabel(value)).toBe("58 in • Brass • 10 mm • 18 oz");
  });

  it("does not make up a cue for a value it cannot read", () => {
    expect(parseCuePreferenceValue("len:999")).toEqual({});
  });
});
