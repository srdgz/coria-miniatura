import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cropCity } from "../city/crop.ts";
import { cityDataSchema } from "../city/schema.ts";
import { pointInRing } from "../geo/polygon.ts";
import { MODEL_DISC } from "../model/area.ts";
import { BRIDGE_STREET } from "../landmarks/bridge.ts";
import { CROSSERS, DRIVERS, WALKERS, populate, travellerAt } from "./inhabitants.ts";
import { buildNetwork } from "./network.ts";
import { DRIVING_KINDS, DRIVING_PART_M, WALKING_KINDS, driveways, walkways } from "./ways.ts";

const data = cityDataSchema.parse(city);
const { streets } = cropCity(data, MODEL_DISC);
const ground = () => 250;
const walkNetwork = buildNetwork(walkways(streets, ground), ground);
const driveNetwork = buildNetwork(driveways(streets, data.walledArea), ground, DRIVING_PART_M);
const streetById = new Map(streets.map((street) => [street.id, street]));
const intramuros = (point: readonly [number, number]) => pointInRing(point, data.walledArea);

describe("walkers", () => {
  const walkers = populate(walkNetwork, { ...WALKERS, favour: intramuros });

  it("are a calm town's worth, mostly starting inside the walls", () => {
    expect(walkers).toHaveLength(WALKERS.count);
    const inside = walkers.filter(({ path }) =>
      intramuros([path.points[0]?.[0] ?? 0, path.points[0]?.[2] ?? 0]),
    );
    expect(inside.length).toBeGreaterThanOrEqual(Math.round(WALKERS.count * 0.75));
  });

  it("never leave the street graph and only use walkable streets", () => {
    for (const walker of walkers) {
      for (const id of walker.path.streets)
        expect(WALKING_KINDS.has(streetById.get(id)?.kind ?? "primary")).toBe(true);
      expect(walker.path.points[0]).toEqual(walker.path.points.at(-1));
    }
  });

  it("cross the Medieval Bridge on its deck, not on the field below", () => {
    const network = buildNetwork(
      walkways(streets, (x) => 230 - x / 100),
      () => 0,
    );
    const deck = network.links.filter((link) => link.street === 84764902).flatMap((link) => link.points);
    expect(deck.length).toBeGreaterThan(10);
    expect(deck.every(([, y]) => y > 200)).toBe(true);
    const drop = walkways(
      [...streets, { ...(streetById.get(84764902) as (typeof streets)[number]), id: 1 }],
      ground,
    );
    expect(drop.filter((way) => way.id === 1)).toHaveLength(0);
  });

  it("walk the same circuit for the same seed, at a walking pace", () => {
    expect(populate(walkNetwork, WALKERS).map((walker) => walker.path.length)).toEqual(
      populate(walkNetwork, WALKERS).map((walker) => walker.path.length),
    );
    for (const walker of walkers) {
      expect(walker.speed).toBeGreaterThanOrEqual(WALKERS.speed[0]);
      expect(walker.speed).toBeLessThanOrEqual(WALKERS.speed[1]);
    }
  });

  it("move along their circuit", () => {
    const walker = walkers[0] as (typeof walkers)[number];
    const now = travellerAt(walker, 10).position;
    const later = travellerAt(walker, 20).position;
    expect(Math.hypot(later[0] - now[0], later[2] - now[2])).toBeGreaterThan(0);
  });
});

describe("crossers", () => {
  const crossers = populate(walkNetwork, { ...CROSSERS, through: BRIDGE_STREET });

  it("all walk over the Medieval Bridge, half of them each way, and come back", () => {
    expect(crossers).toHaveLength(CROSSERS.count);
    for (const crosser of crossers) {
      expect(crosser.path.streets[0]).toBe(BRIDGE_STREET);
      expect(crosser.path.points[0]).toEqual(crosser.path.points.at(-1));
    }
    expect(new Set(crossers.map(({ path }) => String(path.points[0]))).size).toBe(2);
  });

  it("are nobody when the street they cross is not in the network", () => {
    expect(populate(walkNetwork, { ...CROSSERS, through: -1 })).toEqual([]);
  });
});

describe("drivers", () => {
  const drivers = populate(driveNetwork, DRIVERS);
  const named = (id: number) => streetById.get(id)?.name ?? "";

  it("cover the town outside the walls, from the EX-109 to the Casillas road", () => {
    const driven = new Set(drivers.flatMap(({ path }) => path.streets.map(named)));
    for (const name of [
      "Avenida de Extremadura",
      "De Coria (EX-109) a Casillas de Coria",
      "Calle del Hospital",
      "Calle Lagares",
      "Calle del Encierro",
    ])
      expect(driven).toContain(name);
  });

  it("never cross the Medieval Bridge", () => {
    for (const driver of drivers) expect(driver.path.streets).not.toContain(BRIDGE_STREET);
  });

  it("never drive into a pedestrian street or inside the walls", () => {
    expect(drivers).toHaveLength(DRIVERS.count);
    for (const driver of drivers) {
      for (const id of driver.path.streets) {
        const street = streetById.get(id);
        expect(DRIVING_KINDS.has(street?.kind ?? "pedestrian")).toBe(true);
        expect(street?.line.some(intramuros)).toBe(false);
      }
    }
  });
});

describe("populate", () => {
  it("gives nobody to an empty network", () => {
    expect(populate({ nodes: [], links: [], around: [] }, WALKERS)).toEqual([]);
  });

  it("falls back to any start when none is favoured", () => {
    expect(populate(walkNetwork, { ...WALKERS, count: 3, favour: () => false })).toHaveLength(3);
  });
});
