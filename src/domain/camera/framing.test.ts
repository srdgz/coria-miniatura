import { describe, expect, it } from "vitest";
import { overviewFraming, type OverviewInput } from "./framing.ts";

const input: OverviewInput = {
  width: 770,
  depth: 800,
  centerX: 10,
  centerZ: -20,
  fovDeg: 30,
  aspect: 16 / 9,
  elevationDeg: 40,
  azimuthDeg: 45,
  margin: 1.05,
};

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, index) => value - (b[index] ?? 0)));

describe("overviewFraming", () => {
  it("looks at the centre of the base", () => {
    expect(overviewFraming(input).target).toEqual([10, 0, -20]);
  });

  it("keeps the camera above the base at the requested elevation", () => {
    const { position, target } = overviewFraming(input);
    const height = position[1];
    expect(height).toBeGreaterThan(0);
    expect(Math.asin(height / distance(position, target)) / (Math.PI / 180)).toBeCloseTo(40, 6);
  });

  it("moves back far enough for the whole base to fit the narrowest side of the view", () => {
    const { position, target } = overviewFraming(input);
    const radius = (Math.hypot(770, 800) / 2) * 1.05;
    expect(distance(position, target)).toBeCloseTo(radius / Math.sin((15 * Math.PI) / 180), 6);
  });

  it("uses the horizontal field of view on portrait screens", () => {
    const portrait = overviewFraming({ ...input, aspect: 0.5 });
    const landscape = overviewFraming(input);
    expect(distance(portrait.position, portrait.target)).toBeGreaterThan(
      distance(landscape.position, landscape.target),
    );
  });

  it("can look at a point above the base, such as the top of the hill", () => {
    const raised = overviewFraming({ ...input, centerY: 30 });
    const flat = overviewFraming(input);
    expect(raised.target).toEqual([10, 30, -20]);
    expect(raised.position[1] - flat.position[1]).toBeCloseTo(30, 6);
  });
});
