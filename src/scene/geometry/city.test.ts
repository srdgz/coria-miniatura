import { describe, expect, it } from "vitest";
import { MERLON_HEIGHT_M } from "../../domain/city/battlements.ts";
import { ROOF_ALLOWANCE_M } from "../../domain/city/classify.ts";
import type { Building, Street, Wall } from "../../domain/city/schema.ts";
import { area } from "../../domain/geo/polygon.ts";
import {
  BRIDGE_DECK_M,
  BRIDGE_PARAPET_M,
  MERLON_SINK_M,
  PIER_FOOTING_M,
  WALL_FOOTING_M,
  bridgeDeck,
  bridgePrisms,
  merlonPrisms,
  buildingPrism,
  wallPrism,
} from "./city.ts";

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

  it("starts at the lowest ground and puts the eaves under the roof allowance at its centre", () => {
    const prism = buildingPrism(building, slope);
    expect(prism.bottom(20, 10)).toBe(100);
    expect(prism.top(0, 0)).toBeCloseTo(101 + 7.4 - ROOF_ALLOWANCE_M, 6);
    expect(prism.roof).toHaveLength(2);
    expect(prism.facade).toEqual({ base: 100, eave: prism.top(0, 0) });
  });

  it("leaves house windows off places of worship", () => {
    expect(buildingPrism({ ...building, worship: true }, slope).facade).toBeUndefined();
  });

  it("keeps the whole height for a flat roof", () => {
    const prism = buildingPrism({ ...building, roof: "flat" }, slope);
    expect(prism.top(0, 0)).toBeCloseTo(101 + 7.4, 6);
    expect(prism.roof).toEqual([{ a: 0, b: 0, c: prism.top(0, 0) }]);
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

describe("bridges", () => {
  const valley = (x: number) => (x < 10 || x > 90 ? 110 : 100);
  const bridge: Street = {
    id: 9,
    name: "Puente Medieval",
    kind: "pedestrian",
    line: [
      [0, 0],
      [50, 0],
      [100, 0],
    ],
    width: 5,
    bridge: true,
  };

  it("runs the deck in a straight slope between the ground at both ends", () => {
    const deck = bridgeDeck(
      {
        ...bridge,
        line: [
          [0, 0],
          [100, 0],
        ],
      },
      (x) => 110 - x / 10,
    );
    expect(deck(0, 0)).toBe(110);
    expect(deck(50, 0)).toBe(105);
    expect(deck(100, 0)).toBe(100);
    expect(deck(150, 0)).toBe(100);
  });

  it("builds a slab with a parapet and stands piers on the ground where the deck is high enough", () => {
    const [slab, ...piers] = bridgePrisms(bridge, valley);
    if (slab === undefined) throw new Error("No slab");
    expect(slab.top(50, 0)).toBe(110 + BRIDGE_PARAPET_M);
    expect(slab.bottom(50, 0)).toBe(110 - BRIDGE_DECK_M);
    expect(piers.length).toBe(6);
    for (const pier of piers) {
      expect(pier.bottom(50, 0)).toBe(100 - PIER_FOOTING_M);
      expect(pier.top(50, 0)).toBe(110 - BRIDGE_DECK_M);
    }
  });

  it("leaves out the piers where the deck runs close to the ground", () => {
    expect(bridgePrisms(bridge, () => 110)).toHaveLength(1);
  });

  it("copes with a bridge that starts with a repeated point", () => {
    const repeated: Street = {
      ...bridge,
      line: [
        [0, 0],
        [0, 0],
        [100, 0],
      ],
    };
    expect(bridgePrisms(repeated, valley).length).toBeGreaterThan(1);
  });
});

describe("merlonPrisms", () => {
  const line: Wall = {
    id: 3,
    outline: {
      type: "line",
      points: [
        [0, 0],
        [30, 0],
      ],
    },
    height: 9,
    thickness: 2.6,
  };

  it("crowns a wall with merlons that sit just into its top, on both faces", () => {
    const blocks = merlonPrisms(line, slope);
    expect(blocks.length).toBeGreaterThan(20);
    for (const block of blocks) {
      const [x, z] = block.outer[0] ?? [0, 0];
      expect(block.bottom(x, z)).toBeCloseTo(slope(x) + 9 - MERLON_SINK_M, 6);
      expect(block.top(x, z)).toBeCloseTo(slope(x) + 9 + MERLON_HEIGHT_M, 6);
    }
    const sides = new Set(blocks.map((block) => Math.sign(block.outer.reduce((sum, [, z]) => sum + z, 0))));
    expect(sides).toEqual(new Set([1, -1]));
  });

  it("follows the outline of a wall drawn as an area", () => {
    const ring: Wall = {
      ...line,
      outline: {
        type: "ring",
        points: [
          [0, 0],
          [12, 0],
          [12, 4],
          [0, 4],
        ],
      },
    };
    expect(merlonPrisms(ring, slope).length).toBeGreaterThan(8);
  });
});
