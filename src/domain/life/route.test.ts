import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import { seeded } from "../random.ts";
import { buildNetwork, type Network, type Walkway } from "./network.ts";
import {
  WANDER_DETOURS,
  opensFrom,
  pathOf,
  sampleAt,
  shiftPath,
  shortestPath,
  stepStarts,
  wander,
} from "./route.ts";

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
    expect(steps).toHaveLength(4 + WANDER_DETOURS);
    expect(steps.every((step, index) => step.forward === (index % 2 === 0))).toBe(true);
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
});

describe("one-way streets", () => {
  const ring = buildNetwork(
    [
      {
        ...way(1, [
          [0, 0],
          [40, 0],
        ]),
        oneway: true,
      },
      {
        ...way(2, [
          [40, 0],
          [40, 40],
        ]),
        oneway: true,
      },
      {
        ...way(3, [
          [40, 40],
          [0, 40],
        ]),
        oneway: true,
      },
      {
        ...way(4, [
          [0, 40],
          [0, 0],
        ]),
        oneway: true,
      },
    ],
    () => 0,
    undefined,
    true,
  );
  const at = (x: number, z: number) => ring.nodes.findIndex(([nx, nz]) => nx === x && nz === z);

  it("open only from their first end", () => {
    const first = ring.links[0] as (typeof ring.links)[number];
    expect(opensFrom(first, first.from)).toBe(true);
    expect(opensFrom(first, first.to)).toBe(false);
    expect(opensFrom(grid.links[0] as (typeof grid.links)[number], grid.links[0]?.to ?? -1)).toBe(true);
  });

  it("are driven the long way round rather than against the traffic", () => {
    const steps = shortestPath(ring, at(40, 0), at(0, 0));
    expect(steps).toHaveLength(3);
    expect(steps.every((step) => step.forward)).toBe(true);
    for (let seed = 1; seed <= 10; seed += 1)
      expect(wander(ring, at(0, 0), seeded(seed), 100).every((step) => step.forward)).toBe(true);
  });
});

describe("stepStarts and shiftPath", () => {
  const steps = shortestPath(grid, node(0, 0), node(40, 40));
  const path = pathOf(grid, steps);
  const starts = stepStarts(grid, steps);

  it("know where each step begins on the path", () => {
    expect(starts[0]).toBe(0);
    const corner = path.points[starts[1] as number];
    expect(corner?.[0]).toBeCloseTo(40);
    expect(corner?.[2]).toBeCloseTo(0);
  });

  it("move each step to its right-hand side, or leave it where it is", () => {
    const shifted = shiftPath(path, starts, [2, 0]);
    expect(shifted.points[1]?.[2]).toBeCloseTo(2);
    expect(shifted.points.at(-2)).toEqual(path.points.at(-2));
    expect(shifted.streets).toEqual(path.streets);
  });

  it("turns the corner where a round trip starts and ends", () => {
    const round = [1, 2, 3, 4].map((street) => ({
      link: grid.links.findIndex((link) => link.street === street),
      forward: true,
    }));
    const shifted = shiftPath(pathOf(grid, round), stepStarts(grid, round), [1, 1, 1, 1]);
    expect(shifted.points[0]).toEqual(shifted.points.at(-1));
    expect(shifted.points[0]?.[0]).toBeCloseTo(Math.SQRT1_2);
    expect(shifted.points[0]?.[2]).toBeCloseTo(Math.SQRT1_2);
  });

  it("leaves a point alone where the way turns right back", () => {
    const back = {
      ...path,
      points: [
        [0, 0, 0],
        [5, 0, 0],
        [0, 0, 0],
      ] as const,
    };
    expect(shiftPath(back, [0], [2]).points[1]).toEqual([5, 0, 0]);
  });
});
