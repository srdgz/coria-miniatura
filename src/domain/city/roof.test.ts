import { describe, expect, it } from "vitest";
import { evaluate } from "../geo/clip.ts";
import { area, type Vec2 } from "../geo/polygon.ts";
import { ROOF_MAX_RISE_M, ROOF_PITCH_DEG, roofCrossings, roofFaces, roofHeight, roofPlanes } from "./roof.ts";

const long: Vec2[] = [
  [0, 0],
  [20, 0],
  [20, 6],
  [0, 6],
];
const rise = 3 * Math.tan((ROOF_PITCH_DEG * Math.PI) / 180);

describe("roofPlanes", () => {
  it("keeps a flat roof at the eaves", () => {
    const planes = roofPlanes(long, "flat", 10);
    expect(planes).toHaveLength(1);
    expect(roofHeight(planes, [7, 2])).toBe(10);
  });

  it("raises a gabled roof from the long sides to a ridge along the middle", () => {
    const planes = roofPlanes(long, "gabled", 10);
    expect(planes).toHaveLength(2);
    expect(roofHeight(planes, [0, 0])).toBeCloseTo(10, 6);
    expect(roofHeight(planes, [20, 6])).toBeCloseTo(10, 6);
    expect(roofHeight(planes, [0, 3])).toBeCloseTo(10 + rise, 6);
    expect(roofHeight(planes, [20, 3])).toBeCloseTo(10 + rise, 6);
  });

  it("slopes one end down on a three slope roof and both on a four slope one", () => {
    const three = roofPlanes(long, "side-hipped", 10);
    const four = roofPlanes(long, "hipped", 10);
    expect(three).toHaveLength(3);
    expect(four).toHaveLength(4);
    const ends: Vec2[] = [
      [0, 3],
      [20, 3],
    ];
    const threeEnds = ends.map((point) => roofHeight(three, point)).sort((a, b) => a - b);
    expect(threeEnds[0]).toBeCloseTo(10, 6);
    expect(threeEnds[1]).toBeCloseTo(10 + rise, 6);
    for (const point of ends) expect(roofHeight(four, point)).toBeCloseTo(10, 6);
    expect(roofHeight(four, [10, 3])).toBeCloseTo(10 + rise, 6);
  });

  it("caps how high the roof of a very wide building rises", () => {
    const wide: Vec2[] = [
      [0, 0],
      [40, 0],
      [40, 30],
      [0, 30],
    ];
    expect(roofHeight(roofPlanes(wide, "gabled", 0), [20, 15])).toBeCloseTo(ROOF_MAX_RISE_M, 6);
  });

  it("falls back to a flat roof for a plan with no width", () => {
    const line: Vec2[] = [
      [0, 0],
      [5, 0],
      [10, 0],
    ];
    expect(roofPlanes(line, "hipped", 4)).toEqual([{ a: 0, b: 0, c: 4 }]);
  });
});

describe("roofCrossings", () => {
  const planes = roofPlanes(long, "hipped", 10);

  it("finds where a wall passes under the ridge or a hip", () => {
    expect(roofCrossings([0, 0], [0, 6], planes)[0]).toBeCloseTo(0.5, 6);
  });

  it("lists several crossings in order along the wall", () => {
    const crossings = roofCrossings([0, 1], [20, 5], planes);
    expect(crossings.length).toBeGreaterThan(1);
    expect(crossings).toEqual([...crossings].sort((left, right) => left - right));
  });

  it("finds nothing along an eave", () => {
    expect(roofCrossings([4, 0], [16, 0], roofPlanes(long, "gabled", 10))).toEqual([]);
  });
});

describe("roofFaces", () => {
  it("splits the plan into one flat piece for each slope that covers it", () => {
    for (const [shape, count] of [
      ["gabled", 2],
      ["side-hipped", 3],
      ["hipped", 4],
    ] as const) {
      const planes = roofPlanes(long, shape, 10);
      const faces = roofFaces(long, planes);
      expect(faces).toHaveLength(count);
      expect(faces.reduce((sum, face) => sum + area(face.polygon), 0)).toBeCloseTo(120, 6);
      for (const face of faces) {
        for (const point of face.polygon) {
          expect(evaluate(face.plane, point)).toBeCloseTo(roofHeight(planes, point), 6);
        }
      }
    }
  });

  it("keeps a flat roof whole", () => {
    expect(roofFaces(long, roofPlanes(long, "flat", 3))).toEqual([
      { plane: { a: 0, b: 0, c: 3 }, polygon: long },
    ]);
  });

  it("drops a slope that does not reach the piece", () => {
    const corner: Vec2[] = [
      [0, 0],
      [2, 0],
      [0, 1],
    ];
    expect(roofFaces(corner, roofPlanes(long, "hipped", 10)).length).toBeLessThan(4);
  });
});
