import { describe, expect, it } from "vitest";
import { evaluate } from "../geo/clip.ts";
import { area, centroid, type Vec2 } from "../geo/polygon.ts";
import {
  FOOTING_M,
  MERLON_RISE_M,
  MERLON_SINK_M,
  archOpening,
  axis,
  battlements,
  belfry,
  block,
  box,
  combine,
  frameAlong,
  lowest,
  place,
  pointAlong,
  regular,
  spirePlanes,
  spot,
} from "./shapes.ts";

const flat = () => 100;
const square = box({ origin: [0, 0], angle: 0 }, -5, 5, -5, 5);

describe("frames", () => {
  it("places local points along and across a rotated axis", () => {
    const frame = { origin: [10, 20] as Vec2, angle: Math.PI / 2 };
    const [x, z] = place(frame, [3, 1]);
    expect(x).toBeCloseTo(9, 9);
    expect(z).toBeCloseTo(23, 9);
    expect(axis(frame)[1]).toBeCloseTo(1, 9);
    expect(axis(frame, true)[0]).toBeCloseTo(-1, 9);
  });

  it("points a frame from one point to another", () => {
    const frame = frameAlong([0, 0], [0, 5]);
    expect(frame.angle).toBeCloseTo(Math.PI / 2, 9);
    expect(frame.origin).toEqual([0, 0]);
  });

  it("draws boxes and regular polygons of the right size", () => {
    expect(area(square)).toBeCloseTo(100, 9);
    const octagon = regular([4, 4], 2, 8);
    expect(octagon).toHaveLength(8);
    for (const [x, z] of octagon) expect(Math.hypot(x - 4, z - 4)).toBeCloseTo(2, 9);
  });
});

describe("spirePlanes", () => {
  it("rises from the eave at the edges to the apex at the centre, whatever the winding", () => {
    for (const ring of [square, [...square].reverse()]) {
      const planes = spirePlanes(ring, 10, 4);
      const height = (point: Vec2) => Math.min(...planes.map((plane) => evaluate(plane, point)));
      expect(height(centroid(ring))).toBeCloseTo(14, 9);
      expect(height([5, 0])).toBeCloseTo(10, 9);
      expect(height([2.5, 0])).toBeCloseTo(12, 9);
    }
  });
});

describe("block", () => {
  it("sinks its footing under the lowest ground when it starts at street level", () => {
    const slope = (x: number) => 100 + x;
    const solid = block(slope, 100, square, { to: 8, wall: "ashlar" });
    expect(lowest(slope, square)).toBe(95);
    expect(solid.bottom).toBe(95 - FOOTING_M);
    expect(solid.eave).toBe(108);
    expect(solid.roof).toEqual([]);
    expect(solid.top).toBe("ashlar");
    expect(solid.holes).toEqual([]);
    expect(solid.windows).toBe(false);
  });

  it("can start in the air and carry a pitched or pointed roof", () => {
    const hole = box({ origin: [0, 0], angle: 0 }, -1, 1, -1, 1);
    const gabled = block(flat, 100, square, {
      from: 10,
      to: 12,
      roof: { kind: "gabled", pitch: 45, maxRise: 2 },
      wall: "plaster",
      top: "tile",
      holes: [hole],
      windows: true,
    });
    expect(gabled.bottom).toBe(110);
    expect(gabled.roof).toHaveLength(2);
    expect(gabled.top).toBe("tile");
    expect(gabled.holes).toEqual([hole]);
    expect(gabled.windows).toBe(true);
    const spire = block(flat, 100, square, { to: 12, roof: { kind: "spire", rise: 3 }, wall: "stone" });
    expect(spire.roof).toHaveLength(4);
  });

  it("crowns a ring with merlons that stand on its top", () => {
    const merlons = battlements(flat, 100, square, 9, "ashlar");
    expect(merlons.length).toBeGreaterThan(8);
    for (const merlon of merlons) {
      expect(merlon.bottom).toBeCloseTo(109 - MERLON_SINK_M, 9);
      expect(merlon.eave).toBeCloseTo(109 + MERLON_RISE_M, 9);
    }
  });
});

describe("openings", () => {
  it("draws a round-headed arch from the threshold to the crown", () => {
    const arch = archOpening(0, 0, 3, 1, 4);
    expect(arch[0]).toEqual([-1, 0]);
    expect(arch[1]).toEqual([1, 0]);
    expect(Math.max(...arch.map(([, y]) => y))).toBeCloseTo(4, 9);
    expect(arch).toHaveLength(7);
  });

  it("opens the bell stage of a tower on its four sides", () => {
    const sides = belfry({
      frame: { origin: [0, 0], angle: 0 },
      reference: 100,
      half: 5,
      from: 20,
      to: 27,
      openings: 3,
      thickness: 1,
      tone: "ashlar",
    });
    expect(sides).toHaveLength(4);
    for (const side of sides) {
      expect(side.holes).toHaveLength(3);
      expect(side.depth).toBe(1);
      const heights = side.outline.map(([, y]) => y);
      expect(Math.min(...heights)).toBe(120);
      expect(Math.max(...heights)).toBe(127);
      for (const hole of side.holes) {
        expect(Math.min(...hole.map(([, y]) => y))).toBeGreaterThan(120);
        expect(Math.max(...hole.map(([, y]) => y))).toBeLessThan(127);
      }
    }
    expect(sides[0]?.origin).toEqual([0, -4.5]);
    expect(sides[2]?.direction[1]).toBeCloseTo(1, 9);
  });
});

describe("pointAlong", () => {
  const line: Vec2[] = [
    [0, 0],
    [10, 0],
    [10, 10],
  ];

  it("walks along the line and reports the direction of the segment", () => {
    expect(pointAlong(line, 5)).toEqual({ point: [5, 0], direction: [1, 0] });
    expect(pointAlong(line, 15)).toEqual({ point: [10, 5], direction: [0, 1] });
  });

  it("extends the last segment past the end and falls back on a single point", () => {
    expect(pointAlong(line, 25).point).toEqual([10, 15]);
    expect(pointAlong([[3, 4]], 2)).toEqual({ point: [3, 4], direction: [1, 0] });
  });
});

describe("combine", () => {
  it("joins the parts of several models", () => {
    const solid = block(flat, 100, square, { to: 5, wall: "stone" });
    const paving = { outer: square, lift: 0.2, tone: "paving" as const };
    const model = combine(
      { solids: [solid] },
      { pavings: [paving], nests: [spot([1, 2], 7)] },
      { flags: [[0, 9, 0]] },
    );
    expect(model).toEqual({
      solids: [solid],
      profiles: [],
      pavings: [paving],
      nests: [[1, 7, 2]],
      flags: [[0, 9, 0]],
    });
  });
});
