import { describe, expect, it } from "vitest";
import type { Square } from "../city/schema.ts";
import { distance, type Vec2 } from "../geo/polygon.ts";
import {
  crowdSpots,
  TALANQUERA,
  arenaSide,
  seatsOf,
  talanqueraRuns,
  towardArena,
  type TalanqueraPlan,
} from "./talanqueras.ts";

const plaza: Square = {
  id: 1,
  name: "Plaza",
  ring: [
    [0, 0],
    [20, 0],
    [20, 20],
    [0, 20],
  ],
};

describe("talanqueraRuns", () => {
  it("closes a square a few metres inside its edge, all the way round", () => {
    const [run] = talanqueraRuns([plaza], [{ kind: "around", square: 1, gates: [] }]);
    expect(run?.line[0]).toEqual([TALANQUERA.insetM, TALANQUERA.insetM]);
    expect(run?.line.at(-1)).toEqual(run?.line[0]);
    expect(run?.arena).toEqual([10, 10]);
  });

  it("leaves a gate open where the bull comes in and where it goes out", () => {
    const gates: Vec2[] = [
      [10, 2.5],
      [10, 17.5],
    ];
    const runs = talanqueraRuns([plaza], [{ kind: "around", square: 1, gates }]);
    expect(runs).toHaveLength(2);
    for (const { line } of runs)
      for (const point of line)
        for (const gate of gates) expect(distance(point, gate)).toBeGreaterThanOrEqual(TALANQUERA.gateM / 2);
  });

  it("keeps straight runs as they are and skips squares missing from the map", () => {
    const plans: TalanqueraPlan[] = [
      {
        kind: "line",
        line: [
          [0, 0],
          [5, 0],
        ],
        arena: [2, 3],
      },
      { kind: "around", square: 99, gates: [] },
    ];
    expect(talanqueraRuns([plaza], plans)).toEqual([
      {
        line: [
          [0, 0],
          [5, 0],
        ],
        arena: [2, 3],
      },
    ]);
  });

  it("drops scraps too short to stand between two gates", () => {
    const gates: Vec2[] = [
      [2.5, 2.5],
      [2.5, 5],
    ];
    const runs = talanqueraRuns([plaza], [{ kind: "around", square: 1, gates }]);
    expect(runs.every(({ line }) => line.length > 1)).toBe(true);
  });
});

describe("the arena side", () => {
  it("knows which side of a run the arena is on", () => {
    expect(arenaSide([0, 0], [1, 0], [0, 1])).toBe(1);
    expect(arenaSide([0, 0], [1, 0], [0, -1])).toBe(-1);
    expect(towardArena([0, 0], [2, 0], [1, -5])).toEqual([0, -1]);
    expect(towardArena([0, 0], [0, 0], [1, 5])).toEqual([-0, 0]);
  });
});

describe("seatsOf", () => {
  const run = {
    line: [
      [0, 0],
      [10, 0],
    ] as Vec2[],
    arena: [5, 5] as Vec2,
  };

  it("fills four rows above the bars, rising away from the arena and facing it", () => {
    const seats = seatsOf([run], { ...TALANQUERA, filled: 1 });
    const lifts = [...new Set(seats.map(({ lift }) => lift))];
    expect(lifts).toEqual([0, 1, 2, 3].map((row) => TALANQUERA.barsM + row * TALANQUERA.rowRiseM));
    expect(seats.every(({ at }) => at[1] < 0)).toBe(true);
    expect(seats[0]?.heading).toBeCloseTo(0);
  });

  it("leaves some seats empty, the same ones every time", () => {
    const seats = seatsOf([run]);
    expect(seats.length).toBeLessThan(seatsOf([run], { ...TALANQUERA, filled: 1 }).length);
    expect(seatsOf([run])).toEqual(seats);
  });
});

describe("crowdSpots", () => {
  it("puts the sound of each crowd in the middle of its talanquera", () => {
    expect(
      crowdSpots([
        {
          line: [
            [0, 0],
            [10, 0],
          ],
          arena: [5, 5],
        },
        {
          line: [
            [0, 0],
            [6, 0],
            [6, 6],
          ],
          arena: [0, 6],
        },
      ]),
    ).toEqual([
      [5, 0],
      [4, 2],
    ]);
  });
});
