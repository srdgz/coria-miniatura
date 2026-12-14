import type { LatLon } from "../geo/projection.ts";

export const HORIZON_DEG = -0.833;
export const SEARCH_STEP_MS = 10 * 60 * 1000;
export const SEARCH_SPAN_MS = 48 * 60 * 60 * 1000;
export const PRECISION_MS = 1000;

const RADIANS = Math.PI / 180;
const DAY_MS = 86_400_000;
const UNIX_EPOCH_JULIAN = 2440587.5;
const J2000 = 2451545;

const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

export function sunElevation(time: number, { lat, lon }: LatLon): number {
  const days = time / DAY_MS + UNIX_EPOCH_JULIAN - J2000;
  const meanLongitude = wrap(280.46 + 0.9856474 * days);
  const anomaly = wrap(357.528 + 0.9856003 * days) * RADIANS;
  const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RADIANS;
  const obliquity = (23.439 - 0.0000004 * days) * RADIANS;
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(longitude), Math.cos(longitude)) / RADIANS;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(longitude));
  const siderealHours = 18.697374558 + 24.06570982441908 * days;
  const hourAngle = wrap(siderealHours * 15 + lon - rightAscension) * RADIANS;
  const latitude = lat * RADIANS;
  const sine =
    Math.sin(latitude) * Math.sin(declination) +
    Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
  return Math.asin(sine) / RADIANS;
}

export function sunIsUp(time: number, place: LatLon): boolean {
  return sunElevation(time, place) > HORIZON_DEG;
}

export function nextSunChange(time: number, place: LatLon): number {
  const up = sunIsUp(time, place);
  let before = time;
  for (let after = time + SEARCH_STEP_MS; after <= time + SEARCH_SPAN_MS; after += SEARCH_STEP_MS) {
    if (sunIsUp(after, place) !== up) {
      let low = before;
      let high = after;
      while (high - low > PRECISION_MS) {
        const middle = (low + high) / 2;
        if (sunIsUp(middle, place) === up) low = middle;
        else high = middle;
      }
      return high;
    }
    before = after;
  }
  return time + SEARCH_SPAN_MS;
}
