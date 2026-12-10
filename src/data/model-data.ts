import { cityDataSchema, type CityData } from "../domain/city/schema.ts";
import { decodeTerrain } from "../domain/terrain/format.ts";
import type { Heightmap } from "../domain/terrain/heightmap.ts";
import cityUrl from "./city/coria.city.json?url";
import terrainUrl from "./terrain/coria.terrain.bin?url";

export type ModelData = { readonly city: CityData; readonly terrain: Heightmap };

async function download(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${String(response.status)}`);
  return response;
}

let pending: Promise<ModelData> | null = null;

export function loadModelData(): Promise<ModelData> {
  pending ??= Promise.all([download(cityUrl), download(terrainUrl)])
    .then(async ([city, terrain]) => ({
      city: cityDataSchema.parse(await city.json()),
      terrain: decodeTerrain(await terrain.arrayBuffer()),
    }))
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
