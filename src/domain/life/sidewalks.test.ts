import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cropCity } from "../city/crop.ts";
import { BRIDGE_STREET } from "../landmarks/bridge.ts";
import { cityDataSchema, type Street } from "../city/schema.ts";
import type { Ring, Vec2 } from "../geo/polygon.ts";
import { MODEL_DISC } from "../model/area.ts";
import { ZEBRAS, crossingsWith } from "./crossings.ts";
import { facadeIndex } from "./facades.ts";
import { buildNetwork } from "./network.ts";
import { SIDEWALK, WALKING_PART_M, crossingSpots, crossingStreet, sidewalks } from "./sidewalks.ts";

const flat = () => 0;
const walled: Ring = [
  [1000, 1000],
  [1100, 1000],
  [1100, 1100],
  [1000, 1100],
];
const street = (id: number, kind: Street["kind"], line: Vec2[], width = 6, bridge?: true): Street => ({
  id,
  kind,
  line,
  width,
  ...(bridge === undefined ? {} : { bridge }),
});
const block = (x0: number, z0: number, x1: number, z1: number): Ring => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

const streets: Street[] = [
  street(1, "residential", [
    [-50, 0],
    [0, 0],
    [50, 0],
  ]),
  street(2, "residential", [
    [0, 0],
    [0, -25],
    [10, -50],
  ]),
  street(3, "footway", [
    [0, 0],
    [0, 30],
  ]),
  street(4, "footway", [
    [50, 0],
    [70, 10],
  ]),
  street(5, "footway", [
    [50, 0],
    [70, -10],
  ]),
  street(6, "footway", [
    [200, 200],
    [210, 200],
  ]),
  street(7, "residential", [
    [1020, 1020],
    [1050, 1020],
  ]),
  street(8, "residential", [
    [300, 0],
    [310, 0],
    [310, 10],
    [300, 0],
  ]),
  street(9, "residential", [
    [400, 0],
    [440, 0],
  ]),
  street(10, "residential", [
    [400, 0],
    [440, 1],
  ]),
  street(11, "residential", [
    [600, 0],
    [650, 0],
  ]),
  street(12, "residential", [
    [600, 0],
    [650, 15],
  ]),
  street(13, "residential", [
    [800, 0],
    [850, 0],
  ]),
  street(14, "residential", [
    [800, 0],
    [800, -50],
  ]),
  street(15, "footway", [
    [800, 0],
    [770, 3],
  ]),
];
const crossings = [
  { point: [25, 1] as Vec2, signal: true },
  { point: [26, 0] as Vec2, signal: false },
  { point: [500, 500] as Vec2, signal: false },
];
const ways = sidewalks(streets, walled, crossings, flat);
const byId = (id: number) => ways.filter((way) => way.id === id);
const close = (a: Vec2 | undefined, b: Vec2) => {
  expect(a?.[0]).toBeCloseTo(b[0]);
  expect(a?.[1]).toBeCloseTo(b[1]);
};

describe("crossingsWith", () => {
  it("puts the lights first and drops zebras painted under a light", () => {
    expect(
      crossingsWith(
        [[0, 0]],
        [
          [3, 0],
          [20, 0],
        ],
      ),
    ).toEqual([
      { point: [0, 0], signal: true },
      { point: [20, 0], signal: false },
    ]);
    expect(crossingsWith([])).toHaveLength(ZEBRAS.length);
  });
});

describe("sidewalks", () => {
  it("runs a pavement along each side of every driven street", () => {
    expect(byId(1)).toHaveLength(4);
    expect(byId(2)).toHaveLength(2);
    expect(byId(1).every((way) => way.kind === "footway")).toBe(true);
    expect(byId(8)).toHaveLength(0);
  });

  it("meets at the corners of a junction", () => {
    const points = ways.flatMap((way) => way.line);
    expect(points.some(([x, z]) => Math.abs(x - 4) < 1e-9 && Math.abs(z + 4) < 1e-9)).toBe(true);
    expect(points.some(([x, z]) => Math.abs(x) < 1e-9 && Math.abs(z - 4) < 1e-9)).toBe(true);
    for (const [x, z] of points) expect(Number.isFinite(x) && Number.isFinite(z)).toBe(true);
    const fork = points.filter(([x, z]) => Math.hypot(x - 600, z) < 12);
    expect(fork.length).toBeGreaterThan(0);
  });

  it("crosses the street at a crossing, once, and only near a driven street", () => {
    const zebra = ways.filter((way) => way.id < 0);
    expect(zebra.map((way) => way.id)).toEqual([crossingStreet(0)]);
    close(zebra[0]?.line[0], [25, 4]);
    close(zebra[0]?.line[1], [25, -4]);
    expect(ways.some((way) => way.id === 1 && way.line.some(([x, z]) => x === 25 && z === 4))).toBe(true);
  });

  it("joins footpaths to the pavement on their own side of the street", () => {
    close(byId(3)[0]?.line[0], [0, 4]);
    close(byId(4)[0]?.line[0], [50, 4]);
    close(byId(5)[0]?.line[0], [50, -4]);
    close(byId(15)[0]?.line[0], [796, 4]);
    expect(byId(6)[0]?.line).toEqual(streets[5]?.line);
    expect(byId(7)[0]?.line).toEqual(streets[6]?.line);
  });

  it("gives the painted spots of the crossings", () => {
    const [spot] = crossingSpots(streets, walled, crossings);
    expect(spot?.index).toBe(0);
    close(spot?.centre, [25, 0]);
    expect(spot?.width).toBe(6);
  });

  it("make one walking network around the town, with its crossings", () => {
    const data = cityDataSchema.parse(city);
    const { streets: cropped } = cropCity(data, MODEL_DISC);
    const network = buildNetwork(
      sidewalks(cropped, data.walledArea, crossingsWith(data.signals), flat),
      flat,
      WALKING_PART_M,
    );
    expect(network.nodes.length).toBeGreaterThan(150);
    expect(network.links.some((link) => link.street < 0)).toBe(true);
  });
});

describe("sidewalks beside buildings", () => {
  const houses = [
    block(-40, 3, -20, 20),
    block(10, -30, 30, 30),
    block(60, -2, 70, 2),
    block(-70, -2, -60, 2),
  ];
  const facades = facadeIndex(houses);
  const ways = sidewalks(
    [
      street(1, "residential", [
        [-50, 0],
        [50, 0],
      ]),
      street(2, "footway", [
        [50, 0],
        [80, 0],
      ]),
      street(
        BRIDGE_STREET,
        "footway",
        [
          [-50, 0],
          [-80, 0],
        ],
        3,
        true,
      ),
    ],
    walled,
    [],
    flat,
    facades,
  );
  const of = (id: number) => ways.filter((way) => way.id === id).flatMap((way) => way.line);

  it("keeps the pavement off the walls of the houses along it", () => {
    const front = of(1).filter(([x, z]) => x > -40 && x < -20 && z > 0);
    expect(front.length).toBeGreaterThan(0);
    for (const point of front) expect(facades.clear(point, SIDEWALK.facadeM - 1e-9)).toBe(true);
    for (const point of of(2)) expect(facades.clear(point, SIDEWALK.facadeM - 1e-9)).toBe(true);
  });

  it("leaves a pavement deep inside a building, and a bridge, where they are", () => {
    expect(of(1).some(([x, z]) => x === 20 && Math.abs(z) === 4)).toBe(true);
    expect(ways.find((way) => way.id === BRIDGE_STREET)?.line).toHaveLength(2);
  });
});
