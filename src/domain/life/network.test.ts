import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import { NETWORK_STEP_M, buildNetwork, type Walkway } from "./network.ts";

const flat = () => 200;
const way = (id: number, line: Vec2[], extra: Partial<Walkway> = {}): Walkway => ({
  id,
  kind: "pedestrian",
  line,
  ...extra,
});

describe("buildNetwork", () => {
  const square = [
    way(1, [
      [0, 0],
      [20, 0],
      [20, 20],
    ]),
    way(2, [
      [20, 20],
      [0, 20],
      [0, 0],
    ]),
    way(3, [
      [10, 0],
      [10, 20],
    ]),
    way(4, [
      [100, 100],
      [110, 100],
    ]),
  ];

  it("joins streets at shared points and keeps the largest connected part", () => {
    const network = buildNetwork(
      [
        way(1, [
          [0, 0],
          [10, 0],
          [20, 0],
        ]),
        way(2, [
          [10, 0],
          [10, 15],
        ]),
        way(3, [
          [100, 100],
          [110, 100],
        ]),
      ],
      flat,
    );
    expect(network.nodes).toHaveLength(4);
    expect(network.links).toHaveLength(3);
    expect(network.links.map((link) => link.street).sort()).toEqual([1, 1, 2]);
    const junction = network.nodes.findIndex(([x, z]) => x === 10 && z === 0);
    expect(network.around[junction]).toHaveLength(3);
  });

  it("keeps every part at least as long as asked for, when asked", () => {
    const ways = [
      way(1, [
        [0, 0],
        [20, 0],
      ]),
      way(2, [
        [100, 100],
        [110, 100],
      ]),
      way(3, [
        [200, 0],
        [203, 0],
      ]),
      way(4, [
        [300, 0],
        [310, 0],
        [300, 0],
      ]),
    ];
    expect(buildNetwork(ways, flat, 5).links.map((link) => link.street)).toEqual([1, 2]);
    expect(buildNetwork(ways, flat, 50).links).toHaveLength(0);
  });

  it("samples each link every few metres at ground height", () => {
    const network = buildNetwork(square, (x, z) => x + z);
    for (const link of network.links) {
      for (let index = 1; index < link.points.length; index += 1) {
        const [x0, , z0] = link.points[index - 1] as readonly number[] as [number, number, number];
        const [x1, , z1] = link.points[index] as readonly number[] as [number, number, number];
        expect(Math.hypot(x1 - x0, z1 - z0)).toBeLessThanOrEqual(NETWORK_STEP_M + 1e-9);
      }
      for (const [x, y, z] of link.points) expect(y).toBeCloseTo(x + z);
    }
  });

  it("uses a street's own height along it, for bridges", () => {
    const network = buildNetwork(
      [
        way(
          1,
          [
            [0, 0],
            [12, 0],
          ],
          { height: (along) => 300 + along },
        ),
      ],
      flat,
    );
    const heights = network.links[0]?.points.map(([, y]) => y);
    expect(heights?.[0]).toBe(300);
    expect(heights?.at(-1)).toBeCloseTo(312);
  });

  it("drops loops that start and end on the same point and empty input", () => {
    const loop = buildNetwork(
      [
        way(1, [
          [0, 0],
          [5, 0],
          [0, 0],
        ]),
      ],
      flat,
    );
    expect(loop.links).toHaveLength(0);
    expect(buildNetwork([], flat).nodes).toHaveLength(0);
  });
});

describe("buildNetwork for one-way traffic", () => {
  const ways = [
    way(
      1,
      [
        [0, 0],
        [20, 0],
      ],
      { oneway: true },
    ),
    way(
      2,
      [
        [20, 0],
        [10, 15],
      ],
      { oneway: true },
    ),
    way(
      3,
      [
        [10, 15],
        [0, 0],
      ],
      { oneway: true },
    ),
    way(
      4,
      [
        [20, 0],
        [40, 0],
      ],
      { oneway: true },
    ),
    way(5, [
      [0, 0],
      [-20, 0],
    ]),
    way(6, [
      [100, 0],
      [120, 0],
    ]),
    way(7, [
      [120, 0],
      [110, 15],
    ]),
    way(8, [
      [110, 15],
      [100, 0],
    ]),
  ];

  it("keeps only the streets a car can leave and come back to, and no dead ends", () => {
    const network = buildNetwork(ways, flat, 30, true);
    expect(network.links.map((link) => link.street)).toEqual([1, 2, 3, 6, 7, 8]);
    expect(network.links.map((link) => link.oneway)).toEqual([
      true,
      true,
      true,
      undefined,
      undefined,
      undefined,
    ]);
    expect(buildNetwork(ways, flat, undefined, true).links.map((link) => link.street)).toEqual([1, 2, 3]);
  });

  it("ignores one-way marks when walking", () => {
    const network = buildNetwork(ways, flat);
    expect(network.links.map((link) => link.street)).toEqual([1, 2, 3, 4, 5]);
    expect(network.links.every((link) => link.oneway === undefined)).toBe(true);
  });
});

describe("buildNetwork for streets a car could only leave by turning round", () => {
  it("lets cars out of them, one way, in the order the streets run", () => {
    const network = buildNetwork(
      [
        way(1, [
          [0, 0],
          [100, 0],
        ]),
        way(2, [
          [100, 0],
          [100, 100],
        ]),
        way(
          3,
          [
            [100, 100],
            [0, 100],
          ],
          { oneway: true },
        ),
        way(4, [
          [0, 0],
          [0, 100],
        ]),
      ],
      flat,
      undefined,
      true,
    );
    const ends = network.links.map(({ street, from, to }) => [
      street,
      network.nodes[from],
      network.nodes[to],
    ]);
    expect(ends).toEqual([
      [1, [0, 0], [100, 0]],
      [2, [100, 0], [100, 100]],
      [3, [100, 100], [0, 100]],
      [4, [0, 100], [0, 0]],
    ]);
    expect(network.links.every((link) => link.oneway)).toBe(true);
    expect(network.links[3]?.points[0]).toEqual([0, 200, 100]);
  });
});
