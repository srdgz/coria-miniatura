import { describe, expect, it } from "vitest";
import { clusterPoints } from "./clusters.ts";

describe("clusterPoints", () => {
  it("keeps points apart when they are at least the gap away from each other", () => {
    const clusters = clusterPoints(
      [
        { id: 1, x: 0, y: 0 },
        { id: 2, x: 40, y: 0 },
      ],
      40,
    );
    expect(clusters).toEqual([
      { ids: [1], x: 0, y: 0 },
      { ids: [2], x: 40, y: 0 },
    ]);
  });

  it("joins points that overlap, also through a chain, and centres the group between them", () => {
    const clusters = clusterPoints(
      [
        { id: "a", x: 0, y: 0 },
        { id: "far", x: 500, y: 500 },
        { id: "b", x: 30, y: 0 },
        { id: "c", x: 60, y: 0 },
      ],
      40,
    );
    expect(clusters).toEqual([
      { ids: ["a", "b", "c"], x: 30, y: 0 },
      { ids: ["far"], x: 500, y: 500 },
    ]);
  });

  it("joins a later point into a group started by an earlier pair", () => {
    const clusters = clusterPoints(
      [
        { id: 1, x: 0, y: 0 },
        { id: 2, x: 100, y: 0 },
        { id: 3, x: 70, y: 0 },
        { id: 4, x: 35, y: 0 },
      ],
      40,
    );
    expect(clusters.map(({ ids }) => ids)).toEqual([[1, 2, 3, 4]]);
  });

  it("returns nothing for no points", () => {
    expect(clusterPoints([], 40)).toEqual([]);
  });
});
