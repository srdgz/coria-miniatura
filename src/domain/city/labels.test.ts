import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import { labelRuns, lengthOf, readable, straightRuns, subLine } from "./labels.ts";

const measure = (name: string) => name.length;

describe("straightRuns", () => {
  it("cuts a street where it turns more than the limit", () => {
    const runs = straightRuns(
      [
        [0, 0],
        [10, 0],
        [20, 1],
        [20, 20],
      ],
      30,
    );
    expect(runs).toEqual([
      [
        [0, 0],
        [10, 0],
        [20, 1],
      ],
      [
        [20, 1],
        [20, 20],
      ],
    ]);
  });
});

describe("straightRuns heading west", () => {
  it("keeps a street that wobbles around due west in one run", () => {
    expect(
      straightRuns(
        [
          [0, 0],
          [-10, 0.1],
          [-20, -0.1],
        ],
        30,
      ),
    ).toHaveLength(1);
  });
});

describe("subLine and readable", () => {
  const line: Vec2[] = [
    [0, 0],
    [10, 0],
    [10, 10],
  ];

  it("cuts the stretch between two distances along a line", () => {
    expect(subLine(line, 5, 15)).toEqual([
      [5, 0],
      [10, 0],
      [10, 5],
    ]);
    expect(lengthOf(subLine(line, 0, 40))).toBe(20);
  });

  it("turns a line so it runs from west to east", () => {
    expect(
      readable([
        [10, 0],
        [0, 5],
      ]),
    ).toEqual([
      [0, 5],
      [10, 0],
    ]);
    expect(
      readable([
        [0, 0],
        [10, 0],
      ]),
    ).toEqual([
      [0, 0],
      [10, 0],
    ]);
  });
});

describe("labelRuns", () => {
  const street = (name: string | undefined, line: Vec2[], extra: object = {}) => ({
    name,
    kind: "residential" as const,
    line,
    ...extra,
  });

  it("labels each named street once, centred on its longest straight stretch", () => {
    const runs = labelRuns(
      [
        street("Calle Larga", [
          [0, 0],
          [60, 0],
        ]),
        street("Calle Larga", [
          [0, 100],
          [20, 100],
        ]),
      ],
      measure,
    );
    expect(runs).toHaveLength(1);
    expect(runs[0]?.line).toEqual([
      [24.5, 0],
      [35.5, 0],
    ]);
  });

  it("leaves out unnamed streets, paths, bridges, streets too short for their name and crowded labels", () => {
    const runs = labelRuns(
      [
        street(undefined, [
          [0, 0],
          [100, 0],
        ]),
        {
          name: "Senda",
          kind: "footway" as const,
          line: [
            [0, 50],
            [100, 50],
          ] as Vec2[],
        },
        street(
          "Puente",
          [
            [0, 200],
            [100, 200],
          ],
          { bridge: true as const },
        ),
        street("Calle con un nombre muy largo", [
          [0, 300],
          [20, 300],
        ]),
        street("Calle Uno", [
          [0, 400],
          [100, 400],
        ]),
        street("Calle Dos", [
          [0, 405],
          [90, 405],
        ]),
      ],
      measure,
    );
    expect(runs.map((run) => run.name)).toEqual(["Calle Uno"]);
  });
});
