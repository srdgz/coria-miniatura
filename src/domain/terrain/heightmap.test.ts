import { describe, expect, it } from "vitest";
import {
  HEIGHT_SCALE,
  blur,
  decodeHeights,
  encodeHeights,
  heightRange,
  lowestUnder,
  sampleHeight,
  smooth,
  type Heightmap,
} from "./heightmap.ts";

const map: Heightmap = {
  columns: 3,
  rows: 2,
  minX: 0,
  maxX: 20,
  minZ: 0,
  maxZ: 10,
  values: [100, 110, 120, 200, 210, 220],
};

describe("sampleHeight", () => {
  it("gives the exact height on the grid nodes", () => {
    expect(sampleHeight(map, 0, 0)).toBe(100);
    expect(sampleHeight(map, 10, 0)).toBe(110);
    expect(sampleHeight(map, 20, 10)).toBe(220);
  });

  it("interpolates between the nodes", () => {
    expect(sampleHeight(map, 5, 0)).toBe(105);
    expect(sampleHeight(map, 0, 5)).toBe(150);
    expect(sampleHeight(map, 15, 5)).toBe(165);
  });

  it("gives the height of the edge outside the model", () => {
    expect(sampleHeight(map, -50, -50)).toBe(100);
    expect(sampleHeight(map, 50, 50)).toBe(220);
  });
});

describe("lowestUnder", () => {
  it("takes the lowest point of a footprint", () => {
    expect(
      lowestUnder(map, [
        [10, 0],
        [20, 0],
        [20, 10],
        [10, 10],
      ]),
    ).toBe(110);
  });
});

describe("blur", () => {
  it("keeps a flat surface flat and softens a step", () => {
    expect([...blur([5, 5, 5, 5], 2, 2)]).toEqual([5, 5, 5, 5]);
    const stepped = blur([0, 0, 4, 4], 4, 1);
    expect(stepped[1]).toBe(1);
    expect(stepped[2]).toBe(3);
  });
});

describe("encoding", () => {
  it("stores decimetres and reads them back", () => {
    const encoded = encodeHeights([222.04, 268.36]);
    expect([...encoded]).toEqual([2220, 2684]);
    const decoded = decodeHeights(encoded);
    expect(decoded[0]).toBeCloseTo(222, 4);
    expect(decoded[1]).toBeCloseTo(268.4, 4);
    expect(HEIGHT_SCALE).toBe(0.1);
  });

  it("finds the lowest and highest values", () => {
    expect(heightRange(map.values)).toEqual({ min: 100, max: 220 });
  });
});

describe("smooth", () => {
  it("softens steps but never moves a point more than allowed", () => {
    const values = [0, 0, 0, 10, 10, 10];
    const smoothed = smooth(values, 6, 1, 1);
    smoothed.forEach((value, index) => {
      expect(Math.abs(value - (values[index] as number))).toBeLessThanOrEqual(1);
    });
    expect(smoothed[2]).toBe(1);
    expect(smoothed[3]).toBe(9);
    expect(smoothed[0]).toBe(0);
  });
});
