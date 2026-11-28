/**
 * The phone's location, asked for in one place.
 *
 * Four screens used to carry their own copy of "ask permission, read the GPS, turn it into a town
 * name". Each screen still decides how to tell the player something went wrong; this only does the
 * asking and reports which way it went.
 */

import * as Location from "expo-location";
import { roundCoachCoords } from "../coach/types";

export type Coords = { lat: number; lng: number };

export type LocationProblem = "denied" | "failed";

export type PositionResult = { ok: true; coords: Coords } | { ok: false; reason: LocationProblem };

export type PlaceResult =
  | { ok: true; coords: Coords; label: string | null }
  | { ok: false; reason: LocationProblem };

/** "Leeds, England" from a reverse-geocoded address, or null when it has neither part. */
export const placeLabel = (
  place: Pick<Location.LocationGeocodedAddress, "city" | "subregion" | "region" | "country"> | undefined
): string | null => {
  if (!place) return null;
  const label = [place.city ?? place.subregion, place.region ?? place.country].filter(Boolean).join(", ");
  return label || null;
};

/**
 * Where the phone is right now, exactly. For use on the phone only (sorting coaches by distance);
 * nothing here is sent anywhere.
 */
export const getCurrentPosition = async (): Promise<PositionResult> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return { ok: false, reason: "denied" };
    const position = await Location.getCurrentPositionAsync({});
    return { ok: true, coords: { lat: position.coords.latitude, lng: position.coords.longitude } };
  } catch {
    return { ok: false, reason: "failed" };
  }
};

/**
 * A coach's location for their public profile: the town name, and the position rounded to about a
 * kilometre (roundCoachCoords) because other players can see it.
 */
export const getCoachPlace = async (): Promise<PlaceResult> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return { ok: false, reason: "denied" };
    const position = await Location.getCurrentPositionAsync({});
    const { latitude, longitude } = position.coords;
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    return { ok: true, coords: roundCoachCoords(latitude, longitude), label: placeLabel(place) };
  } catch {
    return { ok: false, reason: "failed" };
  }
};
