import { describe, expect, it } from "vitest";
import { BELLS, chimesBetween, chimesOfHour, coriaHour, strikesFor } from "./bells.ts";

const WINTER_EIGHT = Date.parse("2026-12-16T07:00:00Z");
const SUMMER_NOON = Date.parse("2026-06-21T10:00:00Z");
const MINUTE = 60_000;

describe("coriaHour", () => {
  it("reads the hour on Coria's clock in winter and in summer", () => {
    expect(coriaHour(WINTER_EIGHT)).toBe(8);
    expect(coriaHour(SUMMER_NOON)).toBe(12);
  });
});

describe("strikesFor", () => {
  it("strikes the hour on a twelve hour dial", () => {
    expect(strikesFor(8)).toBe(8);
    expect(strikesFor(12)).toBe(12);
    expect(strikesFor(13)).toBe(1);
    expect(strikesFor(0)).toBe(12);
  });
});

describe("chimesOfHour", () => {
  it("strikes eight times at eight, one stroke apart", () => {
    const chimes = chimesOfHour(WINTER_EIGHT);
    expect(chimes).toHaveLength(8);
    expect(chimes.every(({ kind }) => kind === "strike")).toBe(true);
    expect((chimes[1]?.at ?? 0) - (chimes[0]?.at ?? 0)).toBe(BELLS.strikeGapS * 1000);
  });

  it("rings a short peal after the twelve strokes of noon", () => {
    const chimes = chimesOfHour(SUMMER_NOON);
    expect(chimes).toHaveLength(13);
    const peal = chimes.at(-1);
    expect(peal?.kind).toBe("peal");
    expect(peal?.at).toBe(SUMMER_NOON + (12 * BELLS.strikeGapS + BELLS.pealDelayS) * 1000);
  });

  it("keeps quiet at night", () => {
    expect(chimesOfHour(Date.parse("2026-12-16T22:00:00Z"))).toEqual([]);
    expect(chimesOfHour(Date.parse("2026-12-16T06:00:00Z"))).toEqual([]);
  });
});

describe("chimesBetween", () => {
  it("returns only the strokes inside the window, even when it opens mid hour", () => {
    expect(chimesBetween(WINTER_EIGHT - MINUTE, WINTER_EIGHT + MINUTE)).toHaveLength(8);
    expect(chimesBetween(WINTER_EIGHT, WINTER_EIGHT + 3000)).toEqual([
      { at: WINTER_EIGHT + BELLS.strikeGapS * 1000, kind: "strike" },
    ]);
    expect(chimesBetween(WINTER_EIGHT + 10 * MINUTE, WINTER_EIGHT + 20 * MINUTE)).toEqual([]);
  });

  it("spans more than one hour", () => {
    const morning = chimesBetween(WINTER_EIGHT - MINUTE, WINTER_EIGHT + 61 * MINUTE);
    expect(morning).toHaveLength(8 + 9);
  });
});
