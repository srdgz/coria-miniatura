import { describe, expect, it } from "vitest";
import {
  nearestOf,
  swellAt,
  distanceBetween,
  gainAt,
  groundDistance,
  loudestOf,
  panTowards,
  zoneFade,
  type Falloff,
} from "./mix.ts";

const BELL: Falloff = { level: 0.8, nearM: 50, rolloff: 1 };

describe("zoneFade", () => {
  const RIVERSIDE = { innerM: 100, outerM: 200 };

  it("is whole inside the zone, silent outside it and fades in between", () => {
    expect(zoneFade(0, RIVERSIDE)).toBe(1);
    expect(zoneFade(100, RIVERSIDE)).toBe(1);
    expect(zoneFade(150, RIVERSIDE)).toBeCloseTo(0.5);
    expect(zoneFade(200, RIVERSIDE)).toBe(0);
    expect(zoneFade(900, RIVERSIDE)).toBe(0);
  });
});

describe("groundDistance", () => {
  it("measures across the ground, whatever the heights", () => {
    expect(groundDistance([0, 500, 0], [3, -20, 4])).toBe(5);
  });
});

describe("gainAt", () => {
  it("keeps the full level close to the source and fades with distance", () => {
    expect(gainAt(0, BELL)).toBe(0.8);
    expect(gainAt(50, BELL)).toBe(0.8);
    expect(gainAt(100, BELL)).toBeCloseTo(0.4);
    expect(gainAt(450, BELL)).toBeCloseTo(0.8 / 9);
  });
});

describe("distanceBetween", () => {
  it("measures straight lines in metres", () => {
    expect(distanceBetween([0, 0, 0], [3, 4, 12])).toBe(13);
  });
});

describe("panTowards", () => {
  const right = [1, 0, 0] as const;

  it("places a source on the side it lies", () => {
    expect(panTowards([0, 0, 0], right, [10, 0, 0], 0.8)).toBeCloseTo(0.8);
    expect(panTowards([0, 0, 0], right, [-10, 0, 0], 0.8)).toBeCloseTo(-0.8);
    expect(panTowards([0, 0, 0], right, [0, 0, -10], 0.8)).toBeCloseTo(0);
  });

  it("centres a source at the listener", () => {
    expect(panTowards([1, 2, 3], right, [1, 2, 3], 0.8)).toBe(0);
  });
});

describe("loudestOf", () => {
  it("hears the nearest of several sources, and nothing without any", () => {
    expect(
      loudestOf(
        [0, 0, 0],
        [
          [100, 0, 0],
          [50, 0, 0],
        ],
        BELL,
      ),
    ).toBe(0.8);
    expect(loudestOf([0, 0, 0], [], BELL)).toBe(0);
  });
});

describe("nearestOf", () => {
  it("finds the source closest to the listener, counting height", () => {
    expect(
      nearestOf(
        [0, 100, 0],
        [
          [90, 100, 0],
          [0, 0, 10],
          [50, 60, 0],
        ],
      ),
    ).toEqual([50, 60, 0]);
    expect(nearestOf([0, 0, 0], [])).toBeNull();
  });
});

describe("swellAt", () => {
  const swell = { hush: 0.01, level: 0.1, zone: { innerM: 100, outerM: 400 } };

  it("stays at a hush from far away and swells to its level close by", () => {
    expect(swellAt(2000, swell)).toBeCloseTo(0.01);
    expect(swellAt(250, swell)).toBeCloseTo(0.055);
    expect(swellAt(60, swell)).toBeCloseTo(0.1);
  });
});
