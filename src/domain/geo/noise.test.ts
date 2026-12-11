import { describe, expect, it } from "vitest";
import { spotUnit } from "./noise.ts";

describe("spotUnit", () => {
  it("gives the same number in [0, 1) for the same place and salt", () => {
    const values = Array.from({ length: 500 }, (_, index) => spotUnit(index * 3.7, -index * 1.3));
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(spotUnit(12.34, 56.78)).toBe(spotUnit(12.34, 56.78));
    expect(spotUnit(12.34, 56.78, 1)).not.toBe(spotUnit(12.34, 56.78, 2));
  });

  it("spreads its values over the whole range", () => {
    const values = Array.from({ length: 2000 }, (_, index) => spotUnit(index, index * 7));
    const low = values.filter((value) => value < 0.5).length;
    expect(low).toBeGreaterThan(850);
    expect(low).toBeLessThan(1150);
  });
});
