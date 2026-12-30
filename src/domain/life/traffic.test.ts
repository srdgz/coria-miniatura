import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import { facadeIndex } from "./facades.ts";
import { buildNetwork, type Vec3, type Walkway } from "./network.ts";
import { measurePath, sampleAt, type Path } from "./route.ts";
import { SIGNAL_CYCLE, placeOn, placeSignals, type Signal } from "./signals.ts";
import {
  TRAFFIC,
  busyZones,
  drive,
  laneOffset,
  startTraffic,
  stepTraffic,
  trafficAt,
  type Traffic,
  type Vehicle,
} from "./traffic.ts";

const LENGTH = 4;
const line = (from: Vec2, to: Vec2): Path =>
  measurePath([[from[0], 0, from[1]] as Vec3, [to[0], 0, to[1]] as Vec3], [1]);
const vehicle = (path: Path, speed: number, extra: Partial<Vehicle> = {}): Vehicle => ({
  path,
  speed,
  offset: 0,
  seed: 1,
  length: LENGTH,
  lights: [],
  zebras: [],
  ...extra,
});
const at = (travelled: number[], speeds = travelled.map(() => 0)): Traffic => ({
  time: 0,
  travelled,
  speeds,
});
const signal = (offset: number): Signal => ({ link: 0, along: 0, position: [0, 0, 0], heading: 0, offset });
const none = new Set<number>();

function run(
  vehicles: readonly Vehicle[],
  start: Traffic,
  seconds: number,
  lights: Signal[] = [],
  busy = none,
) {
  let traffic = start;
  const frames: Traffic[] = [];
  for (let step = 0; step < seconds / TRAFFIC.stepS; step += 1) {
    traffic = stepTraffic(vehicles, lights, traffic, TRAFFIC.stepS, busy);
    frames.push(traffic);
  }
  return frames;
}

describe("laneOffset", () => {
  it("keeps to the right on two-way streets and to the middle on one-way streets", () => {
    expect(laneOffset(10, false)).toBe(TRAFFIC.laneM);
    expect(laneOffset(4, false)).toBe(1);
    expect(laneOffset(10, true)).toBe(0);
  });
});

describe("stepTraffic", () => {
  const road = line([0, 0], [300, 0]);

  it("queues behind a stopped car instead of driving into it", () => {
    const cars = [vehicle(road, 8), vehicle(road, 0), vehicle(line([0, 100], [300, 100]), 8)];
    const frames = run(cars, at([0, 20, 0]), 10);
    const last = frames.at(-1) as Traffic;
    expect(last.travelled[1]).toBe(20);
    expect((last.travelled[1] as number) - (last.travelled[0] as number)).toBeGreaterThanOrEqual(
      LENGTH + TRAFFIC.gapM - 1e-6,
    );
    expect(last.speeds[0]).toBeCloseTo(0);
    expect(last.travelled[2]).toBeGreaterThan(60);
  });

  it("passes oncoming cars in the other lane but not a car in its own lane", () => {
    const east = vehicle(road, 8);
    const west = vehicle(line([300, 2], [0, 2]), 8);
    const oncoming = run([east, west], at([100, 180]), 4).at(-1) as Traffic;
    expect(oncoming.speeds).toEqual([8, 8]);
    const beside = vehicle(line([0, 2], [300, 2]), 0);
    const blocked = run([east, beside], at([100, 120]), 4).at(-1) as Traffic;
    expect(blocked.travelled[0]).toBeLessThan(120);
  });

  it("lets one car through a junction at a time, the nearest first", () => {
    const across = vehicle(line([0, 0], [0, 300]), 6);
    const along = vehicle(line([-300, 10], [300, 10]), 6);
    for (const start of [
      [290, 0],
      [292, 0],
      [288, 0],
    ]) {
      const frames = run([along, across], at(start), 8);
      const closest = Math.min(
        ...frames.map(({ travelled }) => {
          const a = sampleAt(along.path, travelled[0] as number).position;
          const b = sampleAt(across.path, travelled[1] as number).position;
          return Math.hypot(a[0] - b[0], a[2] - b[2]);
        }),
      );
      expect(closest).toBeGreaterThan(TRAFFIC.crossM);
    }
  });

  it("stops at red and at amber when it can, and goes on green", () => {
    const { period, green } = SIGNAL_CYCLE;
    const car = (mark: number) => vehicle(road, 8, { lights: [{ at: mark, index: 0 }] });
    const red = signal(period - green);
    expect((run([car(20)], at([0]), 10, [red]).at(-1) as Traffic).travelled[0]).toBeLessThanOrEqual(20);
    expect((run([car(20)], at([0]), 10, [signal(0)]).at(-1) as Traffic).travelled[0]).toBeGreaterThan(20);
    const amber = signal(green);
    expect((run([car(20)], at([17], [8]), 0.3, [amber]).at(-1) as Traffic).travelled[0]).toBeLessThanOrEqual(
      20,
    );
    expect((run([car(20)], at([19], [8]), 0.3, [amber]).at(-1) as Traffic).travelled[0]).toBeGreaterThan(20);
  });

  it("looks round the loop for the next light", () => {
    const loop = vehicle(road, 8, { lights: [{ at: 5, index: 0 }] });
    const travelled = (
      run([loop], at([290]), 10, [signal(SIGNAL_CYCLE.period - SIGNAL_CYCLE.green)]).at(-1) as Traffic
    ).travelled[0] as number;
    expect(travelled > 290 || travelled <= 5).toBe(true);
  });

  it("waits at a zebra only while someone is on it", () => {
    const car = vehicle(road, 8, { zebras: [{ at: 20, index: 0 }] });
    expect((run([car], at([0]), 10, [], new Set([0])).at(-1) as Traffic).travelled[0]).toBeLessThanOrEqual(
      20,
    );
    expect((run([car], at([0]), 10).at(-1) as Traffic).travelled[0]).toBeGreaterThan(20);
  });
});

describe("stepTraffic when cars block each other", () => {
  it("lets one of two cars stuck nose to nose go first, and the car behind it waits", () => {
    const east = vehicle(line([0, 0], [300, 0]), 6);
    const west = vehicle(line([300, 0], [0, 0]), 6);
    const behind = vehicle(line([0, 0], [300, 0]), 6);
    const frames = run([east, west, behind], at([100, 190, 92]), 12);
    const last = frames.at(-1) as Traffic;
    expect(last.travelled[0]).toBeGreaterThan(115);
    expect(last.travelled[1]).toBeGreaterThan(200);
    expect(
      frames.some(({ travelled }) => (travelled[0] as number) > 108 && (travelled[1] as number) < 192),
    ).toBe(true);
    for (const { travelled } of frames)
      expect((travelled[0] as number) - (travelled[2] as number)).toBeGreaterThanOrEqual(LENGTH);
  });

  it("lets a car that is only giving way go ahead of the car it holds up", () => {
    const main = vehicle(line([0, 0], [300, 0]), 8);
    const side = vehicle(
      measurePath(
        [
          [20, 0, -30],
          [20, 0, 0],
          [300, 0, 0],
        ],
        [2],
      ),
      8,
    );
    const frames = run([main, side], at([8, 27], [8, 0]), 10);
    const closest = Math.min(
      ...frames.map(({ travelled }) => {
        const a = sampleAt(main.path, travelled[0] as number).position;
        const b = sampleAt(side.path, travelled[1] as number).position;
        return Math.hypot(a[0] - b[0], a[2] - b[2]);
      }),
    );
    expect(closest).toBeGreaterThan(LENGTH);
    expect((frames.at(-1) as Traffic).travelled[1]).toBeGreaterThan(40);
  });
});

describe("startTraffic and trafficAt", () => {
  const road = line([0, 0], [100, 0]);
  const cars = [vehicle(road, 5, { offset: 10 })];
  const busyAt = () => none;

  it("starts everyone where they would be with the road to themselves", () => {
    expect(startTraffic(cars, 2).travelled).toEqual([20]);
    expect(startTraffic(cars, -4).travelled).toEqual([90]);
  });

  it("warms up from a while before, and carries on from the last moment", () => {
    const first = trafficAt(cars, [], undefined, 30, busyAt);
    expect(first.time).toBeCloseTo(30);
    const next = trafficAt(cars, [], first, 31, busyAt);
    expect(next.travelled[0]).toBeCloseTo(((first.travelled[0] as number) + 5) % 100);
    expect(trafficAt(cars, [], next, 10, busyAt)).toEqual(trafficAt(cars, [], undefined, 10, busyAt));
    expect(trafficAt(cars, [], first, 100, busyAt).time).toBeCloseTo(100);
  });

  it("gets to the same moment a few steps at a time", () => {
    let traffic = trafficAt(cars, [], undefined, 30, busyAt, 25);
    expect(traffic.time).toBeCloseTo(30 - TRAFFIC.warmS + 25 * TRAFFIC.stepS);
    for (let turn = 1; turn < 9; turn += 1) traffic = trafficAt(cars, [], traffic, 30, busyAt, 25);
    expect(traffic).toEqual(trafficAt(cars, [], undefined, 30, busyAt));
  });
});

describe("busyZones", () => {
  it("marks the crossings someone is walking over", () => {
    const zones = [
      { point: [0, 0] as Vec2, reach: 4 },
      { point: [50, 0] as Vec2, reach: 4 },
    ];
    expect([...busyZones(zones, [[1, 1]])]).toEqual([0]);
    expect(busyZones(zones, []).size).toBe(0);
  });
});

describe("drive", () => {
  const square: Walkway[] = [
    {
      id: 1,
      kind: "residential",
      line: [
        [0, 0],
        [100, 0],
      ],
    },
    {
      id: 2,
      kind: "residential",
      line: [
        [100, 0],
        [100, 100],
      ],
    },
    {
      id: 3,
      kind: "residential",
      line: [
        [100, 100],
        [0, 100],
      ],
    },
    {
      id: 4,
      kind: "residential",
      line: [
        [0, 100],
        [0, 0],
      ],
    },
  ];
  const network = buildNetwork(square, () => 0, undefined, true);
  const lights = placeSignals(network, [
    [50, 0],
    [0, 50],
  ]);
  const zebras = [undefined, placeOn(network, [100, 50])];
  const crowd = { count: 3, seed: 7, loop: [150, 300] as const, speed: [6, 8] as const };
  const vehicles = drive(network, [{ crowd, length: 5 }], lights, zebras, (link) =>
    laneOffset(6, link.oneway === true),
  );

  it("sends each fleet round the streets in its lane, with the lights and zebras on its way", () => {
    expect(vehicles).toHaveLength(3);
    for (const car of vehicles) {
      expect(car.length).toBe(5);
      expect(car.speed).toBeGreaterThanOrEqual(6);
      expect(car.offset).toBeLessThan(car.path.length);
      expect(car.zebras.every((mark) => mark.index === 1)).toBe(true);
    }
    expect(vehicles.some((car) => car.lights.length > 1)).toBe(true);
    for (const car of vehicles)
      expect(car.lights.map((mark) => mark.at)).toEqual(
        [...car.lights.map((mark) => mark.at)].sort((a, b) => a - b),
      );
    expect(vehicles.some((car) => car.zebras.length > 0)).toBe(true);
    const onTop = vehicles.flatMap((car) => car.path.points).filter(([, , z]) => Math.abs(z) < 1e-9);
    expect(onTop).toHaveLength(0);
  });
});

describe("drive between houses", () => {
  const block = (x0: number, z0: number, x1: number, z1: number): Vec2[] => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const corner = (id: number, from: Vec2, middle: Vec2, to: Vec2): Walkway => ({
    id,
    kind: "residential",
    line: [from, middle, to],
  });
  const network = buildNetwork(
    [
      corner(1, [0, 0], [50, 0], [100, 0]),
      corner(2, [100, 0], [100, 50], [100, 100]),
      corner(3, [100, 100], [50, 100], [0, 100]),
      corner(4, [0, 100], [0, 50], [0, 0]),
    ],
    () => 0,
    undefined,
    true,
  );
  const crowd = { count: 2, seed: 3, loop: [150, 300] as const, speed: [6, 8] as const };
  const vehicles = drive(
    network,
    [{ crowd, length: 4 }],
    [],
    [],
    () => laneOffset(10, false),
    facadeIndex([block(40, 2.5, 60, 20), block(40, -20, 60, -2.5), block(40, 99, 60, 120)]),
  );
  const points = vehicles.flatMap((car) => car.path.points);

  it("draws the lanes in where the houses leave no room, and keeps the middle when there is none", () => {
    const narrow = points.filter(([x, , z]) => x === 50 && Math.abs(z) < 10);
    expect(narrow.length).toBeGreaterThan(0);
    for (const [, , z] of narrow) expect(Math.abs(z)).toBeLessThanOrEqual(2.5 - TRAFFIC.facadeM + 1e-9);
    expect(
      points.filter(([x, , z]) => x === 50 && Math.abs(z - 100) < 10).every(([, , z]) => z === 100),
    ).toBe(true);
  });
});
