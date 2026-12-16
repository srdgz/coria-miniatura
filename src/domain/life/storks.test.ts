import { describe, expect, it } from "vitest";
import type { Vec3 } from "./network.ts";
import {
  CLATTER_EVERY,
  GLIDE_FLAP,
  STORKS,
  clattersBetween,
  settleStorks,
  storkAt,
  type Stork,
} from "./storks.ts";

const nests: Vec3[] = [
  [0, 300, 0],
  [50, 280, 20],
];

describe("storks", () => {
  const storks = settleStorks(nests);

  it("share out the nests and repeat for the same seed", () => {
    expect(storks).toHaveLength(STORKS.count);
    expect(storks.map((stork) => stork.nestIndex)).toEqual([0, 1, 0, 1, 0, 1, 0, 1]);
    expect(settleStorks(nests)).toEqual(storks);
    expect(settleStorks([])).toEqual([]);
  });

  it("rest on the nest, then fly a loop above it and land back", () => {
    for (const stork of storks) {
      const rest = stork.period - stork.flight;
      const start = stork.period * 3 - stork.offset;
      const resting = storkAt(stork, start + rest / 2);
      expect(resting.flying).toBe(false);
      expect(resting.position).toEqual(stork.nest);
      expect(resting.flap).toBe(0);
      const middle = storkAt(stork, start + rest + stork.flight / 2);
      expect(middle.flying).toBe(true);
      expect(middle.position[1]).toBeCloseTo(stork.nest[1] + stork.climb);
      const landing = storkAt(stork, start + stork.period - 0.001);
      expect(
        Math.hypot(landing.position[0] - stork.nest[0], landing.position[2] - stork.nest[2]),
      ).toBeLessThan(0.1);
      expect(Math.abs(landing.position[1] - stork.nest[1])).toBeLessThan(0.1);
    }
  });

  it("stay on the nest at night, after finishing a flight begun before nightfall", () => {
    for (const stork of storks) {
      const rest = stork.period - stork.flight;
      const start = stork.period * 3 - stork.offset;
      const quiet = start + rest / 2;
      expect(storkAt(stork, quiet + stork.period * 4, quiet).flying).toBe(false);
      expect(storkAt(stork, quiet - 1, quiet).flying).toBe(false);
      const airborne = start + rest + stork.flight / 2;
      expect(storkAt(stork, airborne + 1, airborne).flying).toBe(true);
      expect(storkAt(stork, start + stork.period + 0.5, airborne).flying).toBe(false);
      expect(storkAt(stork, start + stork.period * 2 + rest + 1, airborne).flying).toBe(false);
      expect(storkAt(stork, start + stork.period * 2 + rest + 1, null).flying).toBe(true);
    }
  });

  it("flap hard taking off and landing, and glide in between", () => {
    const stork = storks[0] as (typeof storks)[number];
    const rest = stork.period - stork.flight;
    const start = stork.period * 2 - stork.offset + rest;
    const strongest = (from: number, to: number) => {
      let peak = 0;
      for (let time = from; time < to; time += 0.01)
        peak = Math.max(peak, Math.abs(storkAt(stork, time).flap));
      return peak;
    };
    expect(strongest(start, start + 1)).toBeGreaterThan(0.9);
    expect(strongest(start + stork.flight * 0.4, start + stork.flight * 0.4 + 1)).toBeLessThanOrEqual(
      GLIDE_FLAP,
    );
  });
});

describe("clattersBetween", () => {
  const stork: Stork = {
    nest: [1, 2, 3],
    nestIndex: 0,
    period: 100,
    offset: 20,
    flight: 60,
    radius: 50,
    climb: 30,
    loops: 1,
    bearing: 0,
    seed: 4,
  };

  it("clatters on landing at its nest, only on some of its landings", () => {
    const clatters = clattersBetween([stork], 0, 1000, false);
    expect(clatters.map(({ at }) => at)).toEqual([80, 380, 680, 980]);
    expect(clatters.every(({ nest }) => nest === stork.nest)).toBe(true);
    expect(stork.seed % CLATTER_EVERY).toBe(1);
  });

  it("leaves out a landing at the very start of the window and keeps one at its end", () => {
    expect(clattersBetween([stork], 80, 380, false).map(({ at }) => at)).toEqual([380]);
  });

  it("puts the clatters of several storks in time order", () => {
    const other = { ...stork, offset: 0, seed: 0 };
    const times = clattersBetween([stork, other], 0, 700, false).map(({ at }) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times).toContain(300);
  });

  it("keeps quiet at night", () => {
    expect(clattersBetween([stork], 0, 1000, true)).toEqual([]);
  });
});
