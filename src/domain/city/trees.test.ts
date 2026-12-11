import { describe, expect, it } from "vitest";
import { area, pointInRing, type Ring } from "../geo/polygon.ts";
import { ORCHARD_STEP_M, TREE_ROW_STEP_M, WOOD_STEP_M, alongLine, treeSpots } from "./trees.ts";

const square = (size: number): Ring => [
  [0, 0],
  [size, 0],
  [size, size],
  [0, size],
];

describe("alongLine", () => {
  it("drops a point every step along a line with bends, keeping the pace across them", () => {
    const points = alongLine(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      4,
    );
    expect(points).toEqual([
      [0, 0],
      [4, 0],
      [8, 0],
      [10, 2],
      [10, 6],
      [10, 10],
    ]);
  });

  it("keeps the first point of a line with no length", () => {
    expect(
      alongLine(
        [
          [3, 3],
          [3, 3],
        ],
        4,
      ),
    ).toEqual([[3, 3]]);
  });
});

describe("treeSpots", () => {
  it("places single trees, rows and groves, the same way every time", () => {
    const nature = {
      trees: [[50, 50] as const],
      treeRows: [
        [
          [0, 100],
          [7 * TREE_ROW_STEP_M, 100],
        ] as const,
      ],
      green: [
        { kind: "wood" as const, ring: square(90) },
        { kind: "orchard" as const, ring: square(30) },
        { kind: "grass" as const, ring: square(200) },
      ],
    };
    const spots = treeSpots(nature);
    expect(spots).toEqual(treeSpots(nature));
    const count = (kind: string) => spots.filter((spot) => spot.kind === kind).length;
    expect(count("single")).toBe(1);
    expect(count("row")).toBe(8);
    expect(count("wood")).toBeGreaterThan((area(square(90)) / WOOD_STEP_M ** 2) * 0.6);
    expect(count("orchard")).toBe(16);
    for (const spot of spots.filter((item) => item.kind === "wood")) {
      expect(pointInRing([spot.x, spot.z], square(90))).toBe(true);
    }
    expect(spots.every((spot) => spot.size > 0.5 && spot.size < 1.4)).toBe(true);
    expect(ORCHARD_STEP_M).toBeLessThan(WOOD_STEP_M);
  });
});
