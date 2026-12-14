import { describe, expect, it } from "vitest";
import { ORIGIN } from "../model/area.ts";
import { chooseLighting, currentLighting, parseChoice, parseLighting, sunLighting } from "./lighting.ts";

const NOON = Date.parse("2026-12-14T12:00:00Z");
const NIGHT = Date.parse("2026-12-14T22:00:00Z");
const SUNSET = Date.parse("2026-12-14T17:00:00Z");
const NEXT_SUNRISE = Date.parse("2026-12-15T07:41:00Z");
const MINUTE = 60_000;

describe("parseLighting", () => {
  it("accepts day and night only", () => {
    expect(parseLighting("day")).toBe("day");
    expect(parseLighting("night")).toBe("night");
    expect(parseLighting("dusk")).toBeNull();
    expect(parseLighting(null)).toBeNull();
    expect(parseLighting(3)).toBeNull();
  });
});

describe("sunLighting", () => {
  it("is day while the sun is up in Coria and night once it sets", () => {
    expect(sunLighting(NOON, ORIGIN)).toBe("day");
    expect(sunLighting(NIGHT, ORIGIN)).toBe("night");
  });
});

describe("a visitor's choice", () => {
  it("lasts until the next sunset or sunrise", () => {
    const choice = chooseLighting("night", NOON, ORIGIN);
    expect(Math.abs(choice.until - SUNSET)).toBeLessThan(10 * MINUTE);
    expect(currentLighting(NOON, ORIGIN, choice)).toBe("night");
    expect(currentLighting(choice.until - 1, ORIGIN, choice)).toBe("night");
    expect(currentLighting(choice.until + MINUTE, ORIGIN, choice)).toBe("night");
    expect(currentLighting(NIGHT + 12 * 60 * MINUTE, ORIGIN, choice)).toBe("day");
  });

  it("gives way to the sun once it expires", () => {
    const choice = chooseLighting("day", NIGHT, ORIGIN);
    expect(Math.abs(choice.until - NEXT_SUNRISE)).toBeLessThan(10 * MINUTE);
    expect(currentLighting(NIGHT, ORIGIN, choice)).toBe("day");
    expect(currentLighting(choice.until - 1, ORIGIN, choice)).toBe("day");
    expect(currentLighting(NIGHT, ORIGIN, null)).toBe("night");
  });
});

describe("parseChoice", () => {
  it("reads a stored choice back", () => {
    const choice = chooseLighting("night", NOON, ORIGIN);
    expect(parseChoice(JSON.stringify(choice))).toEqual(choice);
  });

  it("ignores anything else", () => {
    expect(parseChoice(null)).toBeNull();
    expect(parseChoice("night")).toBeNull();
    expect(parseChoice("{")).toBeNull();
    expect(parseChoice("null")).toBeNull();
    expect(parseChoice(JSON.stringify({ lighting: "dusk", until: 1 }))).toBeNull();
    expect(parseChoice(JSON.stringify({ lighting: "day", until: "soon" }))).toBeNull();
    expect(parseChoice(JSON.stringify({ lighting: "day", until: null }))).toBeNull();
  });
});
