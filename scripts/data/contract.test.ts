import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fromArrayBuffer } from "geotiff";
import { describe, expect, it } from "vitest";
import { connectedComponents } from "../../src/domain/city/graph.ts";
import { cityDataSchema } from "../../src/domain/city/schema.ts";
import { densify, distance, pointInRing, type Vec2 } from "../../src/domain/geo/polygon.ts";
import { MODEL_BBOX, modelBase, projection } from "../../src/domain/model/area.ts";
import { decodeTerrain } from "../../src/domain/terrain/format.ts";
import { lowestUnder, sampleHeight } from "../../src/domain/terrain/heightmap.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const cityText = readFileSync(join(ROOT, "src", "data", "city", "coria.city.json"), "utf8");
const city = cityDataSchema.parse(JSON.parse(cityText));
const terrainFile = readFileSync(join(ROOT, "src", "data", "terrain", "coria.terrain.bin"));
const terrain = decodeTerrain(
  terrainFile.buffer.slice(terrainFile.byteOffset, terrainFile.byteOffset + terrainFile.byteLength),
);
const rect = modelBase().rect;
const EPSILON = 0.01;
const insideModel = ([x, z]: Vec2) =>
  x >= rect.minX - EPSILON &&
  x <= rect.maxX + EPSILON &&
  z >= rect.minZ - EPSILON &&
  z <= rect.maxZ + EPSILON;
const heightAt = (lat: number, lon: number) => {
  const { x, z } = projection.toLocal({ lat, lon });
  return sampleHeight(terrain, x, z);
};
const closed = (ring: readonly Vec2[]) => [...ring, ring[0] as Vec2];

describe("coria.city.json", () => {
  it("covers the model area and is small enough to download", () => {
    expect(city.meta.bbox).toEqual(MODEL_BBOX);
    expect(gzipSync(cityText).length).toBeLessThan(60 * 1024);
  });

  it("keeps everything inside the model", () => {
    const points: Vec2[] = [
      ...city.buildings.flatMap((building) => building.footprint),
      ...city.walls.flatMap((wall) => wall.outline.points),
      ...city.streets.flatMap((street) => street.line),
      ...city.nature.trees,
      ...city.nature.treeRows.flat(),
      ...city.nature.green.flatMap((green) => green.ring),
      ...city.nature.water.flat(),
      ...city.nature.river.flat(),
    ];
    expect(points.filter((point) => !insideModel(point))).toEqual([]);
  });

  it("has the walled town, its streets and the river", () => {
    expect(city.buildings.filter((building) => building.zone === "intramuros").length).toBeGreaterThan(150);
    expect(city.streets.length).toBeGreaterThan(200);
    expect(city.nature.river.length).toBeGreaterThan(0);
    expect(city.nature.water.length).toBeGreaterThan(0);
  });

  it("closes the walled town with the city wall", () => {
    const wallPoints = city.walls.flatMap((wall) =>
      densify(wall.outline.type === "ring" ? closed(wall.outline.points) : wall.outline.points, 2),
    );
    const outline = densify(closed(city.walledArea), 5);
    const covered = outline.filter((point) => wallPoints.some((wall) => distance(point, wall) < 15));
    expect(covered.length / outline.length).toBeGreaterThan(0.95);
  });

  it("keeps building heights between 2 m and 40 m", () => {
    for (const building of city.buildings) {
      expect(building.height).toBeGreaterThanOrEqual(2);
      expect(building.height).toBeLessThanOrEqual(40);
    }
  });

  it("joins every street of the routing network inside the walls", () => {
    const components = connectedComponents(city.streetGraph);
    expect(components).toHaveLength(1);
    const inside = city.streetGraph.nodes.filter((node) => pointInRing(node, city.walledArea));
    expect(inside.length).toBeGreaterThan(40);
  });

  it("never leaves a building floating above the ground", () => {
    for (const building of city.buildings) {
      const lowest = lowestUnder(terrain, densify(closed(building.footprint), 1));
      expect(building.base).toBeLessThanOrEqual(lowest + 0.1);
    }
  });
});

describe("coria.terrain.bin", () => {
  it("puts the cathedral on the hill and the medieval bridge down by the river", () => {
    expect(Math.abs(heightAt(39.98202, -6.53715) - 263)).toBeLessThanOrEqual(1);
    expect(Math.abs(heightAt(39.9805353, -6.5370022) - 223)).toBeLessThanOrEqual(1);
  });

  it("smooths the survey without moving any point more than 1 m", async () => {
    const tiff = readFileSync(join(ROOT, "data", "raw", "coria.mdt05.tif"));
    const image = await (
      await fromArrayBuffer(tiff.buffer.slice(tiff.byteOffset, tiff.byteOffset + tiff.byteLength))
    ).getImage();
    const [band] = await image.readRasters();
    if (band === undefined || typeof band === "number") throw new Error("No elevation band");
    expect(terrain.columns * terrain.rows).toBe(band.length);
    let worst = 0;
    for (let index = 0; index < band.length; index += 1) {
      worst = Math.max(worst, Math.abs((band[index] as number) - (terrain.values[index] as number)));
    }
    expect(worst).toBeLessThanOrEqual(1.05);
  });
});
