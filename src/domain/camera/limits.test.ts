import { describe, expect, it } from "vitest";
import { MAX_DISTANCE_FACTOR, MIN_DISTANCE_M, cameraLimits } from "./limits.ts";

const input = { minX: -380, maxX: 390, minZ: -280, maxZ: 830, top: 52, overviewDistance: 2400 };

describe("cameraLimits", () => {
  it("keeps the point the camera looks at over the model", () => {
    expect(cameraLimits(input).boundary).toEqual({ min: [-380, 0, -280], max: [390, 52, 830] });
  });

  it("lets the camera back off a bit further than the overview, but not forever", () => {
    expect(cameraLimits(input).maxDistance).toBe(2400 * MAX_DISTANCE_FACTOR);
    expect(cameraLimits({ ...input, overviewDistance: 10 }).maxDistance).toBe(MIN_DISTANCE_M);
  });

  it("never lets the camera go below the horizon or straight overhead", () => {
    const { minPolarAngle, maxPolarAngle } = cameraLimits(input);
    expect(minPolarAngle).toBeGreaterThan(0);
    expect(maxPolarAngle).toBeLessThan(Math.PI / 2);
  });
});
