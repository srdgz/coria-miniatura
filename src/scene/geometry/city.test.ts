import { describe, expect, it } from "vitest";
import type { Building, Street, Wall } from "../../domain/city/schema.ts";
import { area } from "../../domain/geo/polygon.ts";
import { WALL_FOOTING_M, bridgeHeight, buildingPrism, wallPrism } from "./city.ts";

const slope = (x: number) => 100 + x / 10;

describe("buildingPrism", () => {
  const building: Building = {
    id: 1,
    footprint: [
      [0, 0],
      [20, 0],
      [20, 10],
      [0, 10],
    ],
    holes: [],
    base: 100,
    height: 7.4,
    roof: "gabled",
    zone: "intramuros",
  };

  it("starts at the lowest ground and rises its height above the ground at its centre", () => {
    const prism = buildingPrism(building, slope);
    expect(prism.bottom(20, 10)).toBe(100);
    expect(prism.top(0, 0)).toBeCloseTo(101 + 7.4, 6);
  });
});

describe("wallPrism", () => {
  const common = { id: 2, height: 9, thickness: 2.6 };

  it("thickens a wall drawn as a line and follows the slope", () => {
    const wall: Wall = {
      ...common,
      outline: {
        type: "line",
        points: [
          [0, 0],
          [10, 0],
        ],
      },
    };
    const prism = wallPrism(wall, slope);
    expect(area(prism.outer)).toBeCloseTo(26, 6);
    expect(prism.outer).toHaveLength(12);
    expect(prism.top(10, 0)).toBe(110);
    expect(prism.bottom(10, 0)).toBe(101 - WALL_FOOTING_M);
  });

  it("keeps a wall drawn as an area and adds points along its sides", () => {
    const wall: Wall = {
      ...common,
      outline: {
        type: "ring",
        points: [
          [0, 0],
          [6, 0],
          [6, 3],
          [0, 3],
        ],
      },
    };
    const prism = wallPrism(wall, slope);
    expect(area(prism.outer)).toBeCloseTo(18, 6);
    expect(prism.outer.length).toBeGreaterThan(4);
  });
});

describe("bridgeHeight", () => {
  it("runs straight between the heights of both ends instead of dipping into the river bed", () => {
    const street: Street = {
      id: 3,
      kind: "pedestrian",
      width: 5,
      bridge: true,
      line: [
        [0, 0],
        [100, 0],
      ],
    };
    const valley = (x: number) => (x === 0 || x === 100 ? 230 : 220);
    const deck = bridgeHeight(street, valley);
    expect(deck(50, 0)).toBe(230);
    expect(deck(200, 0)).toBe(230);
  });
});
