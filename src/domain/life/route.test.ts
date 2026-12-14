import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import { seeded } from "../random.ts";
import { buildNetwork, type Network, type Walkway } from "./network.ts";
import { farthestFromStart, pathOf, sampleAt, shortestPath, wander } from "./route.ts";

const way = (id: number, line: Vec2[]): Walkway => ({ id, kind: "pedestrian", line });

const grid: Network = buildNetwork(
  [
    way(1, [
      [0, 0],
      [40, 0],
    ]),
    way(2, [
      [40, 0],
      [40, 40],
    ]),
    way(3, [
      [40, 40],
      [0, 40],
    ]),
    way(4, [
      [0, 40],
      [0, 0],
    ]),
    way(5, [
      [40, 0],
      [90, 0],
    ]),
  ],
  () => 0,
);
const node = (x: number, z: number) => grid.nodes.findIndex(([nx, nz]) => nx === x && nz === z);

describe("shortestPath", () => {
  it("takes the shorter way round", () => {
    const steps = shortestPath(grid, node(0, 0), node(40, 40));
    const length = steps.reduce((total, step) => total + (grid.links[step.link]?.length ?? 0), 0);
    expect(length).toBeCloseTo(80);
    expect(shortestPath(grid, node(0, 0), node(0, 0))).toEqual([]);
  });

  it("fails when there is no way", () => {
    const split = buildNetwork(
      [
        way(1, [
          [0, 0],
          [10, 0],
        ]),
      ],
      () => 0,
    );
    const islands: Network = { ...split, nodes: [...split.nodes, [50, 50]], around: [...split.around, []] };
    expect(() => shortestPath(islands, 0, 2)).toThrow("No way");
  });
});

describe("wander", () => {
  it("walks at least the target and comes back to where it started", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const start = node(0, 0);
      const steps = wander(grid, start, seeded(seed), 150);
      const path = pathOf(grid, steps);
      expect(path.length).toBeGreaterThanOrEqual(150);
      expect(path.points[0]).toEqual(path.points.at(-1));
      for (let index = 1; index < steps.length; index += 1) {
        const before = grid.links[steps[index - 1]?.link as number];
        const after = grid.links[steps[index]?.link as number];
        const meet = (steps[index - 1]?.forward ?? true) ? before?.to : before?.from;
        expect([after?.from, after?.to]).toContain(meet);
      }
    }
  });

  it("turns back only at a dead end", () => {
    const lane = buildNetwork(
      [
        way(1, [
          [0, 0],
          [10, 0],
        ]),
      ],
      () => 0,
    );
    const steps = wander(lane, 0, seeded(4), 25);
    expect(steps.map((step) => step.forward)).toEqual([true, false, true, false]);
    const fromEnd = wander(grid, node(90, 0), seeded(4), 60);
    expect(fromEnd[0]?.link).not.toBe(fromEnd[1]?.link);
  });

  it("is the same walk for the same seed", () => {
    expect(wander(grid, 0, seeded(9), 300)).toEqual(wander(grid, 0, seeded(9), 300));
  });
});

describe("sampleAt", () => {
  const path = pathOf(grid, shortestPath(grid, node(0, 0), node(90, 0)));

  it("moves along the path, wraps round and faces the way it goes", () => {
    expect(path.length).toBeCloseTo(90);
    expect(path.streets).toEqual([1, 5]);
    const pose = sampleAt(path, 45);
    expect(pose.position[0]).toBeCloseTo(45);
    expect(pose.heading).toBeCloseTo(Math.PI / 2);
    expect(sampleAt(path, 90 + 10).position[0]).toBeCloseTo(10);
    expect(sampleAt(path, -10).position[0]).toBeCloseTo(80);
    expect(sampleAt(path, 0).position).toEqual([0, 0, 0]);
  });

  it("copes with a path of repeated points", () => {
    const still = {
      points: [
        [1, 2, 3],
        [1, 2, 3],
      ] as const,
      distances: [0, 0],
      length: 1,
      streets: [],
    };
    expect(sampleAt(still, 0.5).position).toEqual([1, 2, 3]);
  });

  it("finds the point farthest from the start", () => {
    expect(farthestFromStart(path)).toEqual([90, 0]);
  });
});
