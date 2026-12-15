import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import type { Vec2 } from "../geo/polygon.ts";
import { viewpointRailings } from "./railings.ts";
import { cityDataSchema, type Wall } from "./schema.ts";

const wall = (id: number, points: Vec2[], type: "line" | "ring" = "line"): Wall => ({
  id,
  outline: { type, points },
  height: 8,
  thickness: 2,
});

describe("viewpointRailings", () => {
  const west = wall(1, [
    [-40, 0],
    [-6, 0],
  ]);
  const east = wall(
    2,
    [
      [6, 0],
      [40, 0],
      [40, 10],
    ],
    "ring",
  );

  it("closes the gap between the two walls next to a viewpoint", () => {
    expect(viewpointRailings([[0, 4]], [west, east])).toEqual([
      [
        [-6, 0],
        [6, 0],
      ],
    ]);
  });

  it("leaves viewpoints with no gap, one wall or no wall nearby alone", () => {
    const closed = wall(3, [
      [-5, 0],
      [5.5, 0],
    ]);
    expect(viewpointRailings([[0, 4]], [west, closed])).toEqual([]);
    expect(viewpointRailings([[0, 4]], [west])).toEqual([]);
    expect(viewpointRailings([[0, 400]], [west, east])).toEqual([]);
  });

  it("finds the railings of the two viewpoints beside the Catedral", () => {
    const data = cityDataSchema.parse(city);
    const railings = viewpointRailings(data.viewpoints, data.walls);
    expect(railings).toHaveLength(2);
    for (const [from, to] of railings) {
      const gap = Math.hypot((to?.[0] ?? 0) - (from?.[0] ?? 0), (to?.[1] ?? 0) - (from?.[1] ?? 0));
      expect(gap).toBeGreaterThan(15);
      expect(gap).toBeLessThan(30);
    }
  });
});
