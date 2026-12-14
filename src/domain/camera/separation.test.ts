import { describe, expect, it } from "vitest";
import { nearestGap, separatingDistance } from "./separation.ts";

describe("separatingDistance", () => {
  it("is the camera distance at which the gap fills the wanted pixels", () => {
    expect(separatingDistance({ gapM: 10, viewportPx: 800, fovDeg: 90, minPx: 40 })).toBeCloseTo(100, 9);
  });

  it("brings the camera closer when the gap is smaller", () => {
    const wide = separatingDistance({ gapM: 20, viewportPx: 800, fovDeg: 40, minPx: 60 });
    const narrow = separatingDistance({ gapM: 5, viewportPx: 800, fovDeg: 40, minPx: 60 });
    expect(narrow).toBeCloseTo(wide / 4, 9);
  });
});

describe("nearestGap", () => {
  it("finds the closest pair on the ground", () => {
    expect(
      nearestGap([
        [0, 0],
        [30, 40],
        [0, 12],
      ]),
    ).toBe(12);
  });

  it("is infinite with fewer than two points", () => {
    expect(nearestGap([[1, 2]])).toBe(Number.POSITIVE_INFINITY);
  });
});
