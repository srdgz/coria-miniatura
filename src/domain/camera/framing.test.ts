import { describe, expect, it } from "vitest";
import {
  boxCorners,
  chapterAngles,
  overviewFraming,
  placeElevationDeg,
  placeFraming,
  screenSpread,
  type OverviewInput,
  type PlaceInput,
} from "./framing.ts";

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

describe("placeFraming", () => {
  const place: PlaceInput = {
    box: { minX: -30, maxX: 30, minZ: -10, maxZ: 10, bottom: 0, top: 40 },
    fovDeg: 30,
    aspect: 16 / 9,
    elevationDeg: 32,
    azimuthDeg: 35,
    margin: 1.6,
    minDistance: 60,
    covered: { top: 0, right: 0, bottom: 0, left: 0 },
  };
  const span = (framing: { position: readonly number[]; target: readonly number[] }) =>
    distance(framing.position, framing.target);

  it("frames the place in the middle of a free screen, near the place", () => {
    const framing = placeFraming(place);
    expect(framing.focal).toEqual([0, 0]);
    expect(distance(framing.target, [0, 20, 0])).toBeLessThan(15);
    expect(span(framing)).toBeGreaterThan(100);
    expect(span(framing)).toBeLessThan(400);
  });

  it("never comes closer than the camera may", () => {
    const framing = placeFraming({
      ...place,
      box: { ...place.box, minX: -1, maxX: 1, minZ: -1, maxZ: 1, top: 2 },
    });
    expect(span(framing)).toBeCloseTo(60, 6);
  });

  it("comes closer with a tighter margin", () => {
    expect(span(placeFraming({ ...place, margin: 1.1 }))).toBeLessThan(span(placeFraming(place)));
  });

  it("slides the view so the place sits beside a panel on either side, or above one at the bottom", () => {
    const beside = placeFraming({ ...place, covered: { top: 0, right: 0.5, bottom: 0, left: 0 } });
    expect(beside.focal[0]).toBeGreaterThan(0);
    expect(beside.focal[1]).toBe(0);
    expect(span(beside)).toBeGreaterThan(span(placeFraming(place)));
    const above = placeFraming({ ...place, covered: { top: 0, right: 0, bottom: 0.4, left: 0 } });
    expect(above.focal[0]).toBe(0);
    expect(above.focal[1]).toBeLessThan(0);
    const between = placeFraming({ ...place, covered: { top: 0.2, right: 0, bottom: 0.2, left: 0 } });
    expect(between.focal[1]).toBe(0);
    expect(span(between)).toBeGreaterThan(span(placeFraming(place)));
    const below = placeFraming({ ...place, covered: { top: 0.3, right: 0, bottom: 0, left: 0 } });
    expect(below.focal[1]).toBeGreaterThan(0);
    const after = placeFraming({ ...place, covered: { top: 0, right: 0, bottom: 0, left: 0.45 } });
    expect(after.focal[0]).toBeLessThan(0);
    expect(after.focal[1]).toBe(0);
    expect(span(after)).toBeGreaterThan(span(placeFraming(place)));
  });

  it("keeps most of the screen for the place however big the panel is", () => {
    const huge = placeFraming({ ...place, covered: { top: 0.5, right: 2, bottom: 0.9, left: 1 } });
    const capped = placeFraming({ ...place, covered: { top: 0.1, right: 0.6, bottom: 0.6, left: 0 } });
    expect(huge).toEqual(capped);
    const negative = placeFraming({ ...place, covered: { top: -1, right: -1, bottom: -1, left: -1 } });
    expect(negative).toEqual(placeFraming(place));
  });
});

describe("placeElevationDeg", () => {
  it("looks down more steeply on a flat place, so the houses round it do not hide it", () => {
    const box = { minX: 0, maxX: 10, minZ: 0, maxZ: 10, bottom: 250, top: 250.3 };
    expect(placeElevationDeg(box, 34, 58)).toBe(58);
    expect(placeElevationDeg({ ...box, top: 270 }, 34, 58)).toBe(34);
  });
});

describe("chapterAngles", () => {
  const swing = { turnDeg: 14, swayDeg: -5 };

  it("keeps the first chapter's view and turns round the place a little more with each chapter", () => {
    const base = { azimuthDeg: 30, elevationDeg: 34 };
    expect(chapterAngles(base, 0, swing)).toEqual(base);
    expect(chapterAngles(base, 1, swing)).toEqual({ azimuthDeg: 44, elevationDeg: 29 });
    expect(chapterAngles(base, 2, swing)).toEqual({ azimuthDeg: 58, elevationDeg: 34 });
  });
});
