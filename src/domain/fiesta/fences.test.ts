import { describe, expect, it } from "vitest";
import data from "../../data/city/coria.city.json";
import { cityDataSchema } from "../city/schema.ts";
import { distance, distanceToSegment, pointInRing, type Line, type Vec2 } from "../geo/polygon.ts";
import { buildNetwork } from "../life/network.ts";
import { measurePath, type Path } from "../life/route.ts";
import { DRIVING_PART_M, driveways, walkways } from "../life/ways.ts";
import { ENCIERRO, looseRoute, openStreets, runRoute } from "./encierro.ts";
import { CATHEDRAL, CAVA, FENCE, LASTING, MIRADOR, isInside, routeFences, type FenceSite } from "./fences.ts";
import { seatsOf, talanqueraRuns } from "./talanqueras.ts";

const HERD_HALF_M = 1.8;

const along = (...points: Vec2[]): Path =>
  measurePath(
    points.map(([x, z]) => [x, 0, z]),
    [1],
  );
const facade = (from: number, to: number, x: number): Line => [
  [x, from],
  [x, to],
];
const site = (solids: readonly Line[], more: Partial<FenceSite> = {}): FenceSite => ({
  route: along([0, 0], [0, 60]),
  solids,
  until: [0, 60],
  yards: [],
  shows: () => true,
  ...more,
});
const gapTo = (route: Path, line: Line) =>
  Math.min(
    ...route.points.map(([x, , z]) =>
      Math.min(...line.slice(1).map((to, index) => distanceToSegment([x, z], line[index] as Vec2, to))),
    ),
  );

describe("routeFences", () => {
  it("leaves a street with houses on both sides alone", () => {
    expect(routeFences(site([facade(-5, 70, 4), facade(-5, 70, -4)]))).toEqual([]);
  });

  it("shuts the mouth of a side street from corner to corner", () => {
    const [fence, ...others] = routeFences(
      site([facade(-5, 20, 4), facade(26, 70, 4), facade(-5, 70, -4), facade(-90, -80, 4)]),
    );
    expect(others).toEqual([]);
    expect(fence).toHaveLength(2);
    expect(fence?.[0]?.[0]).toBeCloseTo(4);
    expect(fence?.[0]?.[1]).toBeCloseTo(20, 0);
    expect(fence?.[1]?.[1]).toBeCloseTo(26, 0);
  });

  it("runs beside the road where the street opens out, and joins the houses at its ends", () => {
    const [fence] = routeFences(site([facade(-5, 10, 4), facade(45, 70, 4), facade(-5, 70, -4)]));
    expect(fence?.[0]?.[0]).toBeCloseTo(4);
    expect(fence?.at(-1)?.[0]).toBeCloseTo(4);
    for (const [x] of fence?.slice(1, -1) ?? []) expect(x).toBeCloseTo(FENCE.besideM);
  });

  it("goes round a bend without stepping into the road", () => {
    const route = along([0, 0], [0, 40], [40, 40]);
    const fences = routeFences(site([], { route, until: [40, 40] }));
    expect(fences).toHaveLength(2);
    for (const fence of fences) expect(gapTo(route, fence)).toBeGreaterThan(HERD_HALF_M);
  });

  it("does not shut a gap too narrow for a bull, nor a corner that would cut across the road", () => {
    expect(routeFences(site([facade(-5, 20, 4), facade(20.8, 70, 4), facade(-5, 70, -4)]))).toEqual([]);
    const tight = routeFences(site([facade(-5, 20, 0.5), facade(26, 70, 0.5), facade(-5, 70, -4)]));
    expect(tight[0]?.length).toBeGreaterThan(2);
  });

  it("stops short of the end, and at the edge of the model", () => {
    const zs = (more: Partial<FenceSite>) =>
      routeFences(site([], more)).flatMap((line) => line.map(([, z]) => z));
    expect(Math.max(...zs({}))).toBeLessThanOrEqual(60 - FENCE.shortOfEndM);
    expect(Math.min(...zs({ shows: ([, z]) => z > 30 }))).toBeGreaterThan(30);
    expect(routeFences(site([], { shows: () => false }))).toEqual([]);
  });

  it("puts nothing along a facade that is only set back", () => {
    const setBack: Line = [
      [4, 20],
      [4.2, 23],
      [4, 26],
    ];
    const open = { solids: [facade(-5, 20, 4), facade(26, 70, 4), facade(-5, 70, -4)] };
    expect(routeFences(site(open.solids))).toHaveLength(1);
    const far = along([0, 0], [0, 60]);
    const turned = site([...open.solids, setBack.map(([x, z]): Vec2 => [x, z])], { route: far });
    expect(routeFences(turned)).toEqual([]);
  });

  it("leaves a yard open for its stands and shuts it further back", () => {
    const shut: Line = [
      [20, 20],
      [20, 26],
    ];
    const fences = routeFences(
      site([facade(-5, 20, 4), facade(26, 70, 4), facade(-5, 70, -4)], {
        yards: [{ at: [4, 23], radiusM: 6, shut }],
      }),
    );
    expect(fences).toEqual([shut]);
  });
});

describe("isInside", () => {
  it("tells the fences within the walls from those outside or across them", () => {
    const walled: Line = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(isInside(facade(2, 8, 5), walled)).toBe(true);
    expect(isInside(facade(2, 18, 5), walled)).toBe(false);
  });
});

describe("the encierro of Coria", () => {
  const city = cityDataSchema.parse(data);
  const route = runRoute(city.streets, () => 0);

  it("puts no fence in front of the house by the gate, nor against the one at the Rollo", () => {
    const closed = (ring: Line): Line => [...ring, ...ring.slice(0, 1)];
    const fences = routeFences({
      route,
      solids: [
        ...city.buildings.map(({ footprint }) => closed(footprint)),
        ...city.walls.map(({ outline }) =>
          outline.type === "ring" ? closed(outline.points) : outline.points,
        ),
      ],
      until: ENCIERRO.approach[0],
      yards: [CAVA],
      shows: () => true,
    });
    const nearest = ([x, z]: Vec2) =>
      Math.min(
        ...fences.flatMap((line) =>
          line.slice(1).map((to, index) => distanceToSegment([x, z], line[index] as Vec2, to)),
        ),
      );
    expect(nearest([-25, -127])).toBeGreaterThan(3);
    expect(nearest([-42, -159])).toBeGreaterThan(3);
    expect(nearest([-42, -137])).toBeLessThan(1);
    expect(nearest([-64.5, -10.5])).toBeLessThan(1);
  });

  const corners = city.buildings.map(({ footprint }): Line => [...footprint, ...footprint.slice(0, 1)]);
  const toHouse = ([x, z]: Vec2) =>
    Math.min(
      ...corners.flatMap((ring) =>
        ring.slice(1).map((to, index) => distanceToSegment([x, z], ring[index] as Vec2, to)),
      ),
    );
  const stands = talanqueraRuns(city.squares).map(({ line }) => line);
  const toStand = (point: Vec2) => Math.min(...stands.flat().map((end) => distance(point, end)));

  it("shuts the Cava from the end of its stands to the house across", () => {
    expect(toStand(CAVA.shut[0] as Vec2)).toBeLessThan(0.1);
    expect(toHouse(CAVA.shut[1] as Vec2)).toBeLessThan(0.3);
  });

  it("keeps the seats out of the houses", () => {
    const inside = seatsOf(talanqueraRuns(city.squares)).filter(({ at }) =>
      city.buildings.some(({ footprint }) => pointInRing(at, footprint)),
    );
    expect(inside).toEqual([]);
  });

  it("shuts the mirador from the Cathedral to the house on the street", () => {
    expect(toHouse(MIRADOR[0] as Vec2)).toBeLessThan(0.1);
    expect(toHouse(MIRADOR.at(-1) as Vec2)).toBeLessThan(0.1);
  });

  it("shuts both ends of the stands by the Cathedral", () => {
    for (const line of CATHEDRAL) {
      expect(Math.min(...line.map(toHouse))).toBeLessThan(0.3);
      expect(Math.min(...line.map(toStand))).toBeLessThan(0.1);
    }
  });

  it("leaves the way of the loose bull clear of the fences that stay up", () => {
    const inner = buildNetwork(
      walkways(city.streets, () => 0).filter(({ line }) =>
        line.every((point) => pointInRing(point, city.walledArea)),
      ),
      () => 0,
    );
    const loose = looseRoute(inner);
    for (const line of LASTING) expect(gapTo(loose, line)).toBeGreaterThan(1.5);
  });

  it("has no cars on its streets, and leaves the rest of the town to them", () => {
    const network = buildNetwork(
      driveways(openStreets(city.streets, route), city.walledArea),
      () => 0,
      DRIVING_PART_M,
      true,
    );
    expect(network.links.length).toBeGreaterThan(50);
    for (const { points } of network.links)
      expect(
        gapTo(
          route,
          points.map(([x, , z]): Vec2 => [x, z]),
        ),
      ).toBeGreaterThan(FENCE.besideM);
  });
});
