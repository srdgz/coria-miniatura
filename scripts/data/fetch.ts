import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { MODEL_BBOX } from "../../src/domain/model/area.ts";
import { OVERPASS_ENDPOINTS, elevationCoverageUrl, overpassQuery } from "./sources.ts";

const RAW_DIR = join(import.meta.dirname, "..", "..", "data", "raw");
const USER_AGENT = "coria-miniatura-data-script";
const ATTEMPTS = 3;

type Request = { method?: string; contentType?: string; body?: string };

async function download(urls: readonly string[], request: Request = {}): Promise<Buffer> {
  const failures: string[] = [];
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    for (const url of urls) {
      try {
        const headers: Record<string, string> = { "User-Agent": USER_AGENT };
        if (request.contentType !== undefined) headers["Content-Type"] = request.contentType;
        const response = await fetch(url, {
          method: request.method ?? "GET",
          headers,
          body: request.body ?? null,
        });
        if (response.ok) return Buffer.from(await response.arrayBuffer());
        failures.push(`${url}: ${String(response.status)} ${response.statusText}`);
      } catch (error) {
        failures.push(`${url}: ${String(error)}`);
      }
    }
    await wait(attempt * 5000);
  }
  throw new Error(`Download failed:\n${failures.join("\n")}`);
}

mkdirSync(RAW_DIR, { recursive: true });

const osm = await download(OVERPASS_ENDPOINTS, {
  method: "POST",
  contentType: "application/x-www-form-urlencoded",
  body: new URLSearchParams({ data: overpassQuery(MODEL_BBOX) }).toString(),
});
const parsed: unknown = JSON.parse(osm.toString("utf8"));
writeFileSync(join(RAW_DIR, "coria.osm.json"), `${JSON.stringify(parsed)}\n`);
console.log(`OpenStreetMap: ${(osm.length / 1024).toFixed(0)} KB`);

const terrain = await download([elevationCoverageUrl(MODEL_BBOX)]);
if (terrain.subarray(0, 2).toString("latin1") !== "II")
  throw new Error("The IGN service did not return a GeoTIFF");
writeFileSync(join(RAW_DIR, "coria.mdt05.tif"), terrain);
console.log(`IGN MDT05: ${(terrain.length / 1024).toFixed(0)} KB`);
