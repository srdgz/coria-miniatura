import { describe, expect, it } from "vitest";
import { ribbon } from "./drape.ts";

const slope = (x: number, z: number) => x + z * 2;

describe("ribbon", () => {
  it("draws a strip of the given width that follows the terrain", () => {
    const strip = ribbon(
      [
        [0, 0],
        [10, 0],
      ],
      4,
      slope,
    );
    expect([...strip.positions]).toEqual([0, 0, 2, 0, 0, -2, 10, 10, 2, 10, 10, -2]);
    expect([...strip.indices]).toEqual([0, 2, 1, 1, 2, 3]);
  });

  it("survives a line with a single point", () => {
    const strip = ribbon([[3, 3]], 2, slope, 1);
    expect(strip.positions).toHaveLength(6);
    expect(strip.indices).toHaveLength(0);
  });
});
