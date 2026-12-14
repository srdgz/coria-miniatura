import { describe, expect, it } from "vitest";
import { ORIGIN } from "../model/area.ts";
import { HORIZON_DEG, SEARCH_SPAN_MS, nextSunChange, sunElevation, sunIsUp } from "./sun.ts";

const MINUTE = 60_000;
const NORTH_POLE = { lat: 89.9, lon: 0 };

const published = [
  { day: "2026-03-20", sunrise: "2026-03-20T06:29:16Z", sunset: "2026-03-20T18:37:55Z" },
  { day: "2026-06-21", sunrise: "2026-06-21T04:57:31Z", sunset: "2026-06-21T19:58:25Z" },
  { day: "2026-09-23", sunrise: "2026-09-23T06:14:44Z", sunset: "2026-09-23T18:22:15Z" },
  { day: "2026-12-21", sunrise: "2026-12-21T07:44:17Z", sunset: "2026-12-21T17:04:09Z" },
];

describe("sun over Coria", () => {
  it.each(published)("rises and sets within two minutes of the published times on $day", (row) => {
    const midnight = Date.parse(`${row.day}T00:00:00Z`);
    const sunrise = nextSunChange(midnight, ORIGIN);
    const sunset = nextSunChange(sunrise + MINUTE, ORIGIN);
    expect(Math.abs(sunrise - Date.parse(row.sunrise))).toBeLessThan(2 * MINUTE);
    expect(Math.abs(sunset - Date.parse(row.sunset))).toBeLessThan(2 * MINUTE);
  });

  it("is high at noon in summer and below the horizon at midnight", () => {
    expect(sunElevation(Date.parse("2026-06-21T12:40:00Z"), ORIGIN)).toBeGreaterThan(70);
    expect(sunIsUp(Date.parse("2026-06-21T00:00:00Z"), ORIGIN)).toBe(false);
    expect(sunIsUp(Date.parse("2026-06-21T12:00:00Z"), ORIGIN)).toBe(true);
  });

  it("finds the next change on the right side of the horizon", () => {
    const noon = Date.parse("2026-12-14T12:00:00Z");
    const change = nextSunChange(noon, ORIGIN);
    expect(sunElevation(change, ORIGIN)).toBeLessThanOrEqual(HORIZON_DEG);
    expect(sunElevation(change - 2000, ORIGIN)).toBeGreaterThan(HORIZON_DEG);
  });

  it("gives up after two days when the sun never changes", () => {
    const polarSummer = Date.parse("2026-06-21T00:00:00Z");
    expect(nextSunChange(polarSummer, NORTH_POLE)).toBe(polarSummer + SEARCH_SPAN_MS);
  });
});
