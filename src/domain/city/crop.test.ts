import { describe, expect, it } from "vitest";
import { cropCity } from "./crop.ts";
import type { CroppedCity } from "./crop.ts";

const disc = { centerX: 0, centerZ: 0, radius: 100 };
const square = (x: number, z: number) =>
  [
    [x, z],
    [x + 10, z],
    [x + 10, z + 10],
    [x, z + 10],
  ] as [number, number][];

const city = {
  buildings: [
    { id: 1, footprint: square(0, 0) },
    { id: 2, footprint: square(88, 0) },
    { id: 3, footprint: square(300, 0) },
  ],
  streets: [
    {
      id: 10,
      line: [
        [0, 0],
        [50, 0],
      ],
    },
    {
      id: 11,
      line: [
        [0, 0],
        [150, 0],
      ],
    },
  ],
  walls: [{ id: 20, outline: { type: "ring", points: square(-20, -20) } }],
} as unknown as CroppedCity;

describe("cropCity", () => {
  it("keeps only what fits whole inside the disc, a few metres in from its edge", () => {
    const cropped = cropCity(city, disc);
    expect(cropped.buildings.map(({ id }) => id)).toEqual([1]);
    expect(cropped.streets.map(({ id }) => id)).toEqual([10]);
    expect(cropped.walls.map(({ id }) => id)).toEqual([20]);
  });

  it("lets the inset be relaxed", () => {
    expect(cropCity(city, disc, 0).buildings.map(({ id }) => id)).toEqual([1, 2]);
  });
});
