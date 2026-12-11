import { describe, expect, it } from "vitest";
import { area, pointInRing, signedArea, type Ring, type Vec2 } from "../geo/polygon.ts";
import { MERLON_DEPTH_M, MERLON_LENGTH_M, MERLON_SPACING_M, merlons } from "./battlements.ts";

const wall: Ring = [
  [0, 0],
  [24, 0],
  [24, 3],
  [0, 3],
];

describe("merlons", () => {
  it("lines the edge of a wall with merlons set inside it at a steady pace", () => {
    const blocks = merlons(wall);
    const perimeter = 2 * (24 + 3);
    expect(blocks.length).toBeGreaterThan(perimeter / MERLON_SPACING_M - 4);
    expect(blocks.length).toBeLessThanOrEqual(perimeter / MERLON_SPACING_M + 1);
    for (const block of blocks) {
      expect(area(block)).toBeCloseTo(MERLON_LENGTH_M * MERLON_DEPTH_M, 6);
      const [sx, sz] = block.reduce<Vec2>((sum, [x, z]) => [sum[0] + x / 4, sum[1] + z / 4], [0, 0]);
      expect(pointInRing([sx, sz], wall)).toBe(true);
    }
  });

  it("works the same whichever way the outline runs and skips repeated points", () => {
    const reversed = [...wall].reverse();
    expect(merlons(reversed)).toHaveLength(merlons(wall).length);
    expect(merlons([wall[0] as Vec2, ...wall])).toHaveLength(merlons(wall).length);
    expect(signedArea(wall)).toBeGreaterThan(0);
  });
});
