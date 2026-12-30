import { describe, expect, it } from "vitest";
import type { Street } from "../city/schema.ts";
import { buildNetwork, type Network } from "../life/network.ts";
import { walkways } from "../life/ways.ts";
import { FIESTA } from "./calendar.ts";
import {
  ENCIERRO,
  RUN_SPEED,
  beside,
  bullAlong,
  encierroRoute,
  groundGap,
  herdAt,
  looseAlong,
  looseBullAt,
  looseRoute,
  nearestNode,
  refuge,
  routeWaypoints,
  runnerAt,
  runners,
  type Runner,
  squeezed,
} from "./encierro.ts";
import { facadeIndex } from "../life/facades.ts";

const flat = () => 0;
const street = (id: number, line: Street["line"]): Street => ({ id, kind: "living", line, width: 4.5 });
const streets: Street[] = [
  street(1, [
    [0, 0],
    [0, 100],
  ]),
  street(2, [
    [0, 100],
    [100, 100],
  ]),
  street(3, [
    [100, 100],
    [100, 300],
  ]),
  street(4, [
    [0, 100],
    [-50, 100],
  ]),
];
const network = buildNetwork(walkways(streets, flat), flat);
const plan = { streets: [1, 2, 3], toril: [104, 300] as const };

describe("routeWaypoints", () => {
  it("chains the streets end to end and finishes at the toril", () => {
    expect(routeWaypoints(streets, plan)).toEqual([
      [0, 0],
      [0, 100],
      [0, 100],
      [100, 100],
      [100, 100],
      [100, 300],
      [104, 300],
    ]);
  });

  it("starts a lone street at the end farthest from the toril", () => {
    expect(routeWaypoints(streets, { streets: [3], toril: [100, 310] })).toEqual([
      [100, 100],
      [100, 300],
      [100, 310],
    ]);
  });

  it("turns streets drawn the other way round", () => {
    const reversed = streets.map((item) => ({ ...item, line: [...item.line].reverse() }));
    expect(routeWaypoints(reversed, plan)[0]).toEqual([0, 0]);
  });

  it("joins a street drawn in pieces into one stretch, from end to end", () => {
    const pieces = [
      street(8, [
        [100, 200],
        [100, 300],
      ]),
      street(8, [
        [100, 100],
        [100, 200],
      ]),
    ];
    const waypoints = routeWaypoints(pieces, { streets: [8], toril: [100, 300] });
    expect(waypoints).toEqual([
      [100, 100],
      [100, 300],
      [100, 300],
    ]);
    const split = buildNetwork(walkways(pieces, flat), flat);
    const route = encierroRoute(
      split,
      [
        [100, 100],
        [100, 200],
        [100, 300],
      ],
      flat,
    );
    expect(route.streets).toEqual([8]);
    expect(route.length).toBe(200);
  });

  it("refuses a street that is not in the map", () => {
    expect(() => routeWaypoints(streets, { streets: [9], toril: [0, 0] })).toThrow("9");
  });
});

describe("encierroRoute", () => {
  it("follows the streets and reaches the toril", () => {
    const route = encierroRoute(network, routeWaypoints(streets, plan), flat);
    expect(route.length).toBeCloseTo(404);
    expect(route.streets).toEqual([1, 2, 3]);
    expect(route.points.at(-1)).toEqual([104, 0, 300]);
  });

  it("can walk the last stretch straight through given points, off the streets", () => {
    const route = encierroRoute(network, routeWaypoints(streets, plan), flat, [[102, 280]]);
    expect(route.streets).toEqual([1, 2, 3]);
    expect(route.points.some(([x, , z]) => x === 102 && z === 280)).toBe(true);
    expect(route.points.at(-1)).toEqual([104, 0, 300]);
  });

  it("crosses straight where the streets make a long detour, and stops at a toril on a node", () => {
    const u = [
      street(5, [
        [0, 0],
        [0, 50],
      ]),
      street(6, [
        [0, 50],
        [20, 50],
      ]),
      street(7, [
        [20, 50],
        [20, 0],
      ]),
    ];
    const loop = buildNetwork(walkways(u, flat), flat);
    const route = encierroRoute(
      loop,
      [
        [0, 50],
        [0, 50],
        [0, 0],
        [20, 0],
      ],
      flat,
    );
    expect(route.streets).toEqual([5]);
    expect(route.length).toBeCloseTo(70);
    expect(route.points.at(-1)).toEqual([20, 0, 0]);
  });

  it("crosses straight between pieces that do not join", () => {
    const split: Network = {
      nodes: [
        [0, 0],
        [10, 0],
      ],
      links: [],
      around: [[], []],
    };
    expect(
      encierroRoute(
        split,
        [
          [0, 0],
          [10, 0],
        ],
        flat,
      ).length,
    ).toBe(10);
  });
});

describe("the herd", () => {
  const route = encierroRoute(network, routeWaypoints(streets, plan), flat);

  it("runs the official route in a minute and a half, so the map only sees its end", () => {
    expect(RUN_SPEED * FIESTA.runS).toBe(ENCIERRO.officialM);
    expect(bullAlong(route, FIESTA.runS)).toBeCloseTo(route.length);
    expect(herdAt(route, 0)).toBeNull();
  });

  it("brings the bull with four steers around it", () => {
    const herd = herdAt(route, 60);
    expect(herd?.cabestros).toHaveLength(4);
    expect(
      groundGap(herd?.bull.position ?? [0, 0, 0], herd?.cabestros[0]?.position ?? [0, 0, 0]),
    ).toBeLessThan(4);
  });

  it("keeps the steer in front from passing the toril, and drops those still out of sight", () => {
    const end = herdAt(route, FIESTA.runS);
    expect(end?.cabestros[0]?.position[0]).toBeCloseTo(104);
    const entering = herdAt(route, (ENCIERRO.officialM - route.length) / RUN_SPEED + 0.5);
    expect(entering?.cabestros.length).toBeLessThan(4);
  });
});

describe("beside", () => {
  it("moves back and to the right of where the figure faces", () => {
    const pose = { position: [0, 0, 0] as const, heading: 0 };
    expect(beside(pose, 2, 1).position).toEqual([1, 0, -2]);
  });
});

describe("runners", () => {
  const route = encierroRoute(network, routeWaypoints(streets, plan), flat);
  const runner = (overrides: Partial<Runner>): Runner => ({
    lead: 10,
    sway: 0,
    rate: 0,
    phase: 0,
    side: 1,
    seed: 1,
    ...overrides,
  });

  it("is the same crowd every time", () => {
    expect(runners()).toEqual(runners());
    expect(runners()).toHaveLength(ENCIERRO.runners.count);
  });

  it("run ahead of the bull and hide while still off the map", () => {
    expect(runnerAt(route, runner({}), 0)).toBeNull();
    const ahead = runnerAt(route, runner({}), 80);
    expect(ahead?.position[0]).toBeCloseTo(101);
  });

  it("jump to the wall when the bull catches them", () => {
    expect(runnerAt(route, runner({ lead: 1, side: -0.4 }), 80)?.position[0]).toBeCloseTo(
      100 - ENCIERRO.runners.wall,
    );
    expect(runnerAt(route, runner({ lead: 1, side: 0 }), 80)?.position[0]).toBeCloseTo(
      100 + ENCIERRO.runners.wall,
    );
  });

  it("spread out in the plaza once past the toril", () => {
    const inside = runnerAt(route, runner({ lead: 30 }), FIESTA.runS);
    expect(inside?.position[0]).toBeGreaterThan(102);
  });
});

describe("squeezed", () => {
  const pose = { position: [0, 0, 0], heading: 0 } as const;
  const between = (x: number) =>
    facadeIndex([
      [
        [x, -10],
        [x + 5, -10],
        [x + 5, 10],
        [x, 10],
      ],
    ]);

  it("keeps the side it wants where there is room, and closes in where there is not", () => {
    expect(squeezed(between(5), 0.75)(pose, 1.3)).toBe(1.3);
    expect(squeezed(between(1.5), 0.75)(pose, 1.3)).toBeCloseTo(0.75);
    expect(squeezed(between(1.5), 0.75)(pose, -1.3)).toBe(-1.3);
    expect(squeezed(between(0.2), 0.75)(pose, 1.3)).toBe(0);
  });

  it("keeps the herd and the runners off the houses", () => {
    const tight = squeezed(between(-400), 1);
    const route = encierroRoute(network, routeWaypoints(streets, plan), flat);
    expect(herdAt(route, 80, tight)?.cabestros).toHaveLength(4);
    expect(herdAt(route, 80, () => 0)?.cabestros[0]).not.toEqual(herdAt(route, 80)?.cabestros[0]);
    const [first] = runners();
    if (first === undefined) throw new Error("No runners");
    expect(runnerAt(route, first, 70, () => 0)).not.toEqual(runnerAt(route, first, 70));
  });
});

describe("the loose bull", () => {
  const loose = looseRoute(network, { ...ENCIERRO, toril: [100, 300] });

  it("wanders from the toril and comes back", () => {
    expect(loose.points[0]).toEqual([100, 0, 300]);
    expect(loose.length).toBeGreaterThan(ENCIERRO.loose.loopM);
  });

  it("keeps moving forward, faster and slower", () => {
    for (let time = 0; time < 600; time += 7) expect(looseAlong(time + 1)).toBeGreaterThan(looseAlong(time));
    expect(looseBullAt(loose, 0).position).toEqual([100, 0, 300]);
  });

  it("sends people to the walls and the window bars when it comes near", () => {
    expect(refuge(5)).toBe(1);
    expect(refuge(20)).toBeCloseTo(0.5);
    expect(refuge(40)).toBe(0);
  });
});

describe("nearestNode", () => {
  it("finds the closest crossing", () => {
    expect(network.nodes[nearestNode(network, [98, 290])]).toEqual([100, 300]);
  });
});
