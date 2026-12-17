import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fromArrayBuffer } from "geotiff";
import { describe, expect, it } from "vitest";
import { connectedComponents } from "../../src/domain/city/graph.ts";
import { cityDataSchema } from "../../src/domain/city/schema.ts";
import { densify, distance, pointInRing, type Vec2 } from "../../src/domain/geo/polygon.ts";
import { ENCIERRO, encierroRoute, routeWaypoints } from "../../src/domain/fiesta/encierro.ts";
import { standing, talanqueraRuns } from "../../src/domain/fiesta/talanqueras.ts";
import { buildNetwork, NETWORK_STEP_M } from "../../src/domain/life/network.ts";
import { walkways } from "../../src/domain/life/ways.ts";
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

describe("the encierro", () => {
  const flat = () => 0;
  const route = encierroRoute(
    buildNetwork(walkways(city.streets, flat), flat),
    routeWaypoints(city.streets, ENCIERRO),
    flat,
    ENCIERRO.approach,
  );

  it("runs Sierra de Gata, Encierro, Paños and Cuatro Calles in that order, without gaps", () => {
    const order = ENCIERRO.streets.map((id) => route.streets.indexOf(id));
    expect(order.every((position) => position >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (let index = 1; index < route.points.length; index += 1) {
      const [x0, , z0] = route.points[index - 1] as readonly [number, number, number];
      const [x1, , z1] = route.points[index] as readonly [number, number, number];
      expect(Math.hypot(x1 - x0, z1 - z0)).toBeLessThanOrEqual(NETWORK_STEP_M + EPSILON);
    }
  });

  it("is no longer than the official 555 m, which start beyond the map", () => {
    expect(route.length).toBeGreaterThan(350);
    expect(route.length).toBeLessThanOrEqual(ENCIERRO.officialM);
  });

  it("ends at the toril, between the church of Santiago and the music school", () => {
    const [x, , z] = route.points.at(-1) as readonly [number, number, number];
    expect([x, z]).toEqual(ENCIERRO.toril);
    const toWall = (from: Vec2, to: Vec2) => {
      const [px, pz] = ENCIERRO.toril;
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
      const t = Math.max(0, Math.min(1, ((px - from[0]) * dx + (pz - from[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(px - from[0] - t * dx, pz - from[1] - t * dz);
    };
    const near = (id: number) => {
      const ring = city.buildings.find((building) => building.id === id)?.footprint ?? [];
      return Math.min(
        ...ring.map((corner, index) => toWall(corner, ring[(index + 1) % ring.length] as Vec2)),
      );
    };
    expect(near(645338990)).toBeLessThan(4);
    expect(near(645338989)).toBeLessThan(4);
  });

  it("crosses the plaza by its doors to the toril without running into a stand", () => {
    const crosses = ([a, b]: [Vec2, Vec2], [c, d]: [Vec2, Vec2]) => {
      const side = (p: Vec2, q: Vec2, r: Vec2) =>
        (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    };
    const fences = standing(talanqueraRuns(city.squares)).flatMap(({ line }) =>
      line.slice(1).map((point, index): [Vec2, Vec2] => [line[index] as Vec2, point]),
    );
    const end = route.points
      .filter(([x, , z]) => distance([x, z], ENCIERRO.toril) < 45)
      .map(([x, , z]): Vec2 => [x, z]);
    const steps = end.slice(1).map((point, index): [Vec2, Vec2] => [end[index] as Vec2, point]);
    expect(steps.length).toBeGreaterThan(5);
    for (const step of steps) for (const fence of fences) expect(crosses(step, fence)).toBe(false);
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
