import { describe, expect, it } from "vitest";
import type { Ring } from "../geo/polygon.ts";
import { FACADE_CELL_M, facadeIndex } from "./facades.ts";

const block = (x0: number, z0: number, x1: number, z1: number): Ring => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

describe("facadeIndex", () => {
  const facades = facadeIndex([block(0, 0, 3 * FACADE_CELL_M, 5), block(100, 100, 104, 104)]);

  it("tells a point inside a building or too close to its walls from a clear one", () => {
    expect(facades.clear([25, 2], 0.5)).toBe(false);
    expect(facades.clear([25, 5.3], 0.5)).toBe(false);
    expect(facades.clear([25, 5.5], 0.5)).toBe(true);
    expect(facades.clear([102, 99], 0.5)).toBe(true);
    expect(facades.clear([102, 99.8], 0.5)).toBe(false);
    expect(facades.clear([-500, 40], 0.5)).toBe(true);
  });

  it("tells the least a point has to move to be clear of the walls", () => {
    expect(facades.lack([25, 2], 0.5)).toBeCloseTo(2.5);
    expect(facades.lack([25, 5.3], 0.5)).toBeCloseTo(0.2);
    expect(facades.lack([25, 5.5], 0.5)).toBe(0);
    expect(facades.lack([25, 8], 0.5)).toBe(0);
    expect(facades.lack([-500, 40], 0.5)).toBe(0);
  });

  it("leaves everything clear when there are no buildings", () => {
    expect(facadeIndex([]).clear([0, 0], 10)).toBe(true);
  });
});
