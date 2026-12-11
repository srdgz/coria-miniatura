import { describe, expect, it } from "vitest";
import { boxCorners, overviewFraming, screenSpread, type OverviewInput } from "./framing.ts";

const input: OverviewInput = {
  width: 770,
  depth: 800,
  centerX: 10,
  centerZ: -20,
  bottom: -10,
  top: 40,
  fovDeg: 30,
  aspect: 16 / 9,
  elevationDeg: 40,
  azimuthDeg: 45,
  margin: 1.05,
};

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, index) => value - (b[index] ?? 0)));

describe("boxCorners", () => {
  it("lists the eight corners of the base between its bottom and its top", () => {
    const corners = boxCorners(input);
    expect(corners).toHaveLength(8);
    expect(corners).toContainEqual([-375, -10, -420]);
    expect(corners).toContainEqual([395, 40, 380]);
  });

  it("uses a flat base at the centre height when no bottom or top is given", () => {
    const corners = boxCorners({
      width: 2,
      depth: 2,
      centerX: 0,
      centerZ: 0,
      centerY: 5,
      fovDeg: 30,
      aspect: 1,
      elevationDeg: 40,
      azimuthDeg: 0,
      margin: 1,
    });
    expect(new Set(corners.map((corner) => corner[1]))).toEqual(new Set([5]));
    const unset = boxCorners({
      width: 2,
      depth: 2,
      centerX: 0,
      centerZ: 0,
      fovDeg: 30,
      aspect: 1,
      elevationDeg: 40,
      azimuthDeg: 0,
      margin: 1,
    });
    expect(new Set(unset.map((corner) => corner[1]))).toEqual(new Set([0]));
  });
});

describe("overviewFraming", () => {
  it("keeps the camera above the base at the requested elevation", () => {
    const { position, target } = overviewFraming(input);
    expect(position[1]).toBeGreaterThan(target[1]);
    expect(Math.asin((position[1] - target[1]) / distance(position, target)) / (Math.PI / 180)).toBeCloseTo(
      40,
      6,
    );
  });

  it("fits the whole base in the view with the margin to spare, centred on screen", () => {
    const framing = overviewFraming(input);
    const spread = screenSpread(boxCorners(input), framing, input);
    expect(Math.max(-spread.minX, spread.maxX, -spread.minY, spread.maxY)).toBeLessThanOrEqual(
      1 / 1.05 + 1e-6,
    );
    expect(Math.max(-spread.minX, spread.maxX, -spread.minY, spread.maxY)).toBeGreaterThan(0.85);
    expect(Math.abs(spread.minX + spread.maxX)).toBeLessThan(0.05);
    expect(Math.abs(spread.minY + spread.maxY)).toBeLessThan(0.05);
  });

  it("moves further back on portrait screens", () => {
    const portrait = overviewFraming({ ...input, aspect: 0.5 });
    const landscape = overviewFraming(input);
    expect(distance(portrait.position, portrait.target)).toBeGreaterThan(
      distance(landscape.position, landscape.target),
    );
  });
});
