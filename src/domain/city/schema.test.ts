import { describe, expect, it } from "vitest";
import { cityDataSchema } from "./schema.ts";

const square = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

const city = {
  meta: {
    source: "OpenStreetMap",
    fetchedAt: "2026-12-10T19:29:16Z",
    bbox: { south: 39.9755, west: -6.541, north: 39.9855, east: -6.532 },
    origin: { lat: 39.983, lon: -6.5364 },
  },
  walledArea: square,
  buildings: [
    { id: 1, footprint: square, holes: [], base: 263, height: 7.4, roof: "gabled", zone: "intramuros" },
  ],
  walls: [
    { id: 2, outline: { type: "line", points: square.slice(0, 2) }, height: 9, thickness: 2.6 },
    { id: 3, outline: { type: "ring", points: square }, height: 9, thickness: 2.6 },
  ],
  streets: [{ id: 4, name: "Plaza de San Pedro", kind: "pedestrian", line: square.slice(0, 2), width: 5 }],
  streetGraph: { nodes: square.slice(0, 2), edges: [[0, 1, 10, "pedestrian"]] },
  signals: [[3, 4]],
  squares: [
    {
      id: 3,
      name: "Plaza de España",
      ring: [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
    },
  ],
  viewpoints: [],
  nature: { trees: [[1, 1]], treeRows: [], green: [{ kind: "grass", ring: square }], water: [], river: [] },
};

describe("cityDataSchema", () => {
  it("accepts a well formed city", () => {
    expect(cityDataSchema.parse(city).buildings[0]?.zone).toBe("intramuros");
  });

  it("rejects broken rings, unknown street kinds and walls without an outline type", () => {
    expect(cityDataSchema.safeParse({ ...city, walledArea: square.slice(0, 2) }).success).toBe(false);
    expect(
      cityDataSchema.safeParse({ ...city, streets: [{ ...city.streets[0], kind: "motorway" }] }).success,
    ).toBe(false);
    expect(
      cityDataSchema.safeParse({ ...city, walls: [{ ...city.walls[0], outline: { points: square } }] })
        .success,
    ).toBe(false);
  });
});
