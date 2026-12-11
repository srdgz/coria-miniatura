import { describe, expect, it } from "vitest";
import { distance } from "../geo/polygon.ts";
import { lampSpots } from "./lamps.ts";

describe("lampSpots", () => {
  it("lines a street with lamps at a steady spacing, starting half a step in", () => {
    const spots = lampSpots(
      [
        [
          [0, 0],
          [50, 0],
          [50, 50],
        ],
      ],
      20,
    );
    expect(spots[0]).toEqual([10, 0]);
    expect(spots).toHaveLength(5);
    expect(spots[2]).toEqual([50, 0]);
    expect(spots[3]).toEqual([50, 20]);
  });

  it("does not crowd lamps where streets meet or run side by side", () => {
    const spots = lampSpots(
      [
        [
          [0, 0],
          [100, 0],
        ],
        [
          [0, 2],
          [100, 2],
        ],
      ],
      20,
    );
    expect(spots).toHaveLength(5);
    for (const [index, spot] of spots.entries())
      for (const other of spots.slice(index + 1)) expect(distance(spot, other)).toBeGreaterThanOrEqual(15);
  });

  it("leaves a street shorter than half a step dark", () => {
    expect(
      lampSpots(
        [
          [
            [0, 0],
            [5, 0],
          ],
        ],
        20,
      ),
    ).toEqual([]);
  });
});
