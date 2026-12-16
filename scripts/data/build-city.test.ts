import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { area, signedArea } from "../../src/domain/geo/polygon.ts";
import { MODEL_BBOX, modelBase, projection } from "../../src/domain/model/area.ts";
import type { Heightmap } from "../../src/domain/terrain/heightmap.ts";
import { buildCity } from "./build-city.ts";
import { overpassSchema } from "./osm.ts";

const osm = overpassSchema.parse(
  JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", "san-pedro.osm.json"), "utf8")),
);
const rect = modelBase().rect;
const slope: Heightmap = {
  columns: 2,
  rows: 2,
  minX: rect.minX,
  maxX: rect.maxX,
  minZ: rect.minZ,
  maxZ: rect.maxZ,
  values: [270, 270, 220, 220],
};
const city = buildCity({ osm, terrain: slope, projection, bbox: MODEL_BBOX, rect });

describe("buildCity on the Plaza de San Pedro", () => {
  it("builds the town hall with its courtyard as a hole", () => {
    const townHall = city.buildings.find((building) => building.id === 14996518);
    expect(townHall?.holes).toHaveLength(1);
    expect(townHall?.zone).toBe("intramuros");
    expect(signedArea(townHall?.footprint ?? [])).toBeGreaterThan(0);
    expect(signedArea(townHall?.holes[0] ?? [])).toBeLessThan(0);
  });

  it("keeps the wall out of the buildings", () => {
    const wallIds = new Set(city.walls.map((wall) => wall.id));
    expect(wallIds.size).toBeGreaterThan(0);
    expect(city.buildings.some((building) => wallIds.has(building.id))).toBe(false);
  });

  it("names the square and links its streets", () => {
    expect(city.streets.some((street) => street.name === "Plaza de San Pedro")).toBe(true);
    expect(city.streetGraph.edges.length).toBeGreaterThan(0);
  });

  it("keeps the square's outline", () => {
    const square = city.squares.find(({ id }) => id === 50547714);
    expect(square?.name).toBe("Plaza de San Pedro");
    expect(area(square?.ring ?? [])).toBeGreaterThan(100);
  });

  it("drops footprints too small to draw", () => {
    expect(city.buildings.every((building) => area(building.footprint) >= 6)).toBe(true);
  });

  it("produces the same result as last time", () => {
    expect(city).toMatchSnapshot();
  });
});
