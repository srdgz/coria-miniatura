import { describe, expect, it } from "vitest";
import { distance, type Vec2 } from "../geo/polygon.ts";
import { KERB_INSET_M, KERB_OUT_M, lampSpots, placeLamps } from "./lamps.ts";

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

describe("placeLamps", () => {
  const avenue = {
    line: [
      [0, 0],
      [60, 0],
    ] as Vec2[],
    width: 9,
    kind: "primary",
  };
  const lane = {
    line: [
      [0, 0],
      [60, 0],
    ] as Vec2[],
    width: 4.5,
    kind: "living",
  };
  const facade: Vec2[] = [
    [0, 3],
    [60, 3],
    [60, 10],
    [0, 10],
  ];

  it("stands posts on the pavement of a street with traffic, one side then the other", () => {
    const lamps = placeLamps([avenue], [], 20, [avenue]);
    expect(lamps.map((lamp) => lamp.kind)).toEqual(["post", "post", "post"]);
    expect(lamps[0]?.position).toEqual([10, 4.5 + KERB_OUT_M]);
    expect(lamps[1]?.position[1]).toBeCloseTo(-4.5 - KERB_OUT_M);
  });

  it("never stands a post on the carriageway of a street it meets", () => {
    const crossing = {
      line: [
        [20, -30],
        [20, 30],
      ] as Vec2[],
      width: 12,
      kind: "primary",
    };
    const lamps = placeLamps([avenue, crossing], [], 20, [avenue, crossing]);
    expect(lamps.length).toBeGreaterThan(0);
    for (const { position } of lamps) {
      expect(Math.abs(position[1]) >= 4.5 || Math.abs(position[0] - 20) >= 6).toBe(true);
      expect(Math.abs(position[0] - 20) >= 6 || Math.abs(position[1]) >= 6).toBe(true);
    }
    const squeezed = {
      ...lane,
      line: [
        [0, 0],
        [60, 0],
      ] as Vec2[],
    };
    const beside = (z: number) => ({
      ...avenue,
      line: [
        [0, z],
        [60, z],
      ] as Vec2[],
    });
    expect(placeLamps([{ ...squeezed, kind: "primary" }], [], 20, [beside(6), beside(-6)])).toEqual([]);
    expect(placeLamps([avenue], [], 20, [avenue, beside(8)])).toHaveLength(3);
    expect(placeLamps([avenue], [], 20, [avenue, beside(8), beside(-8)])).toEqual([]);
    const block = (z: number): Vec2[] => [
      [-10, z],
      [70, z],
      [70, z + 20],
      [-10, z + 20],
    ];
    expect(placeLamps([avenue], [block(4.6)], 20, [avenue]).every(({ position }) => position[1] < 0)).toBe(
      true,
    );
  });

  it("gives each post the width of the street it stands in, not of one beside or around it", () => {
    const beside = {
      line: [
        [0, 20],
        [60, 20],
      ] as Vec2[],
      width: 3,
      kind: "pedestrian",
    };
    const around = {
      line: [
        [-60, -60],
        [120, -60],
        [120, 60],
      ] as Vec2[],
      width: 6,
      kind: "pedestrian",
    };
    const lamps = placeLamps([beside, around, avenue], [], 20);
    const inAvenue = lamps.filter(({ position }) => Math.abs(position[1]) < 10 && position[0] < 70);
    expect(inAvenue).toHaveLength(3);
    for (const { position } of inAvenue) expect(Math.abs(position[1])).toBeCloseTo(4.5 - KERB_INSET_M);
  });

  it("stands posts just inside the edge of a street without traffic", () => {
    const lamps = placeLamps([{ ...avenue, kind: "pedestrian", name: "Plaza Mayor" }], [], 20);
    expect(lamps[0]?.position).toEqual([10, 4.5 - KERB_INSET_M]);
  });

  it("hangs lamps on the nearest facade of a narrow street, facing the street", () => {
    const lamps = placeLamps([lane], [facade], 20);
    expect(lamps.every((lamp) => lamp.kind === "wall")).toBe(true);
    expect(lamps[0]?.position).toEqual([10, 3]);
    expect(lamps[0]?.facing).toBeCloseTo(Math.PI);
  });

  it("stands posts in squares and where no facade is close enough", () => {
    expect(placeLamps([{ ...lane, name: "Plaza del Rollo" }], [facade], 20)[0]?.kind).toBe("post");
    const far = facade.map(([x, z]): Vec2 => [x, z + 20]);
    expect(placeLamps([lane], [far], 20)[0]?.kind).toBe("post");
    expect(placeLamps([lane], [], 20)[0]?.kind).toBe("post");
  });

  it("copes with repeated corners and picks the street each lamp belongs to", () => {
    const repeated: Vec2[] = [
      [0, 3],
      [0, 3],
      [60, 3],
      [60, 10],
    ];
    const side = {
      line: [
        [0, 40],
        [60, 40],
      ] as Vec2[],
      width: 4.5,
      kind: "residential",
    };
    const lamps = placeLamps([lane, side], [repeated], 20);
    expect(lamps.filter((lamp) => lamp.kind === "wall")).toHaveLength(3);
    expect(lamps.filter((lamp) => lamp.kind === "post")).toHaveLength(3);
    expect(
      placeLamps(
        [
          {
            ...lane,
            line: [
              [0, 0],
              [0, 0],
              [60, 0],
            ],
          },
        ],
        [],
        20,
      ),
    ).toHaveLength(3);
    const corner = {
      ...lane,
      line: [
        [0, 0],
        [60, 0],
        [60, 60],
      ] as Vec2[],
    };
    expect(placeLamps([corner], [], 20).every((lamp) => lamp.kind === "post")).toBe(true);
  });
});
