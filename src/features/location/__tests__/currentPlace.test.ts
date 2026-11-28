import * as Location from "expo-location";
import { getCoachPlace, getCurrentPosition, placeLabel } from "../currentPlace";

jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const mocked = Location as jest.Mocked<typeof Location>;

const grant = (status: "granted" | "denied") =>
  mocked.requestForegroundPermissionsAsync.mockResolvedValue({ status } as Awaited<
    ReturnType<typeof Location.requestForegroundPermissionsAsync>
  >);

const at = (latitude: number, longitude: number) =>
  mocked.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude, longitude } } as Location.LocationObject);

beforeEach(() => jest.resetAllMocks());

describe("a place's label", () => {
  it("is the town and region", () => {
    expect(placeLabel({ city: "Leeds", subregion: "West Yorkshire", region: "England", country: "United Kingdom" })).toBe(
      "Leeds, England"
    );
  });

  it("falls back to the subregion and country", () => {
    expect(placeLabel({ city: null, subregion: "Cornwall", region: null, country: "United Kingdom" })).toBe(
      "Cornwall, United Kingdom"
    );
  });

  it("is null when there is nothing to show", () => {
    expect(placeLabel(undefined)).toBeNull();
    expect(placeLabel({ city: null, subregion: null, region: null, country: null })).toBeNull();
  });
});

describe("the phone's own position", () => {
  it("is exact, since it never leaves the phone", async () => {
    grant("granted");
    at(53.480812, -2.242631);
    await expect(getCurrentPosition()).resolves.toEqual({ ok: true, coords: { lat: 53.480812, lng: -2.242631 } });
  });

  it("says when permission is refused, without reading the GPS", async () => {
    grant("denied");
    await expect(getCurrentPosition()).resolves.toEqual({ ok: false, reason: "denied" });
    expect(mocked.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it("says when the GPS fails", async () => {
    grant("granted");
    mocked.getCurrentPositionAsync.mockRejectedValue(new Error("timeout"));
    await expect(getCurrentPosition()).resolves.toEqual({ ok: false, reason: "failed" });
  });
});

describe("a coach's public place", () => {
  it("is rounded to about a kilometre, with the town name", async () => {
    grant("granted");
    at(53.480812, -2.242631);
    mocked.reverseGeocodeAsync.mockResolvedValue([
      { city: "Manchester", region: "England" } as Location.LocationGeocodedAddress,
    ]);
    await expect(getCoachPlace()).resolves.toEqual({
      ok: true,
      coords: { lat: 53.48, lng: -2.24 },
      label: "Manchester, England",
    });
  });

  it("has no label when the address lookup finds nothing", async () => {
    grant("granted");
    at(51.5074, -0.1278);
    mocked.reverseGeocodeAsync.mockResolvedValue([]);
    await expect(getCoachPlace()).resolves.toEqual({ ok: true, coords: { lat: 51.51, lng: -0.13 }, label: null });
  });

  it("says when permission is refused", async () => {
    grant("denied");
    await expect(getCoachPlace()).resolves.toEqual({ ok: false, reason: "denied" });
  });

  it("says when the lookup fails", async () => {
    grant("granted");
    at(51.5074, -0.1278);
    mocked.reverseGeocodeAsync.mockRejectedValue(new Error("offline"));
    await expect(getCoachPlace()).resolves.toEqual({ ok: false, reason: "failed" });
  });
});
