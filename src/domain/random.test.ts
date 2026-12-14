import { describe, expect, it } from "vitest";
import { between, pick, seeded } from "./random.ts";

describe("seeded", () => {
  it("repeats the same numbers for the same seed, all in [0, 1)", () => {
    const first = seeded(7);
    const second = seeded(7);
    const values = Array.from({ length: 200 }, () => first());
    expect(values).toEqual(Array.from({ length: 200 }, () => second()));
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(new Set(values).size).toBe(200);
  });

  it("gives different numbers for different seeds", () => {
    expect(seeded(1)()).not.toBe(seeded(2)());
  });
});

describe("between and pick", () => {
  it("stay inside their range", () => {
    const random = seeded(3);
    for (let index = 0; index < 100; index += 1) {
      const value = between(random, 2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThan(5);
      expect(["a", "b", "c"]).toContain(pick(random, ["a", "b", "c"]));
    }
  });

  it("refuses an empty list", () => {
    expect(() => pick(seeded(1), [])).toThrow("empty");
  });
});
