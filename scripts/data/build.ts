import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { MODEL_BBOX, modelBase, projection } from "../../src/domain/model/area.ts";
import { encodeTerrain } from "../../src/domain/terrain/format.ts";
import { heightRange } from "../../src/domain/terrain/heightmap.ts";
import { buildCity } from "./build-city.ts";
import { overpassSchema } from "./osm.ts";
import { readTerrain } from "./terrain.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const RAW_DIR = join(ROOT, "data", "raw");
const CITY_FILE = join(ROOT, "src", "data", "city", "coria.city.json");
const TERRAIN_FILE = join(ROOT, "src", "data", "terrain", "coria.terrain.bin");

function write(path: string, content: string | Uint8Array) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const osm = overpassSchema.parse(JSON.parse(readFileSync(join(RAW_DIR, "coria.osm.json"), "utf8")));
const terrain = await readTerrain(readFileSync(join(RAW_DIR, "coria.mdt05.tif")), projection);
const city = buildCity({ osm, terrain, projection, bbox: MODEL_BBOX, rect: modelBase().rect });

const json = `${JSON.stringify(city)}\n`;
write(CITY_FILE, json);
write(TERRAIN_FILE, new Uint8Array(encodeTerrain(terrain)));

const { min, max } = heightRange(terrain.values);
console.log(
  [
    `City: ${String(city.buildings.length)} buildings, ${String(city.walls.length)} wall pieces, ${String(city.streets.length)} street pieces, ${(json.length / 1024).toFixed(0)} KB`,
    `Terrain: ${String(terrain.columns)} x ${String(terrain.rows)} cells, ${min.toFixed(1)} to ${max.toFixed(1)} m`,
  ].join("\n"),
);
