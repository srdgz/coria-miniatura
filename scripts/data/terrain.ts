import { fromArrayBuffer } from "geotiff";
import type { Projection } from "../../src/domain/geo/projection.ts";
import { smooth, type Heightmap } from "../../src/domain/terrain/heightmap.ts";

export const MAX_SMOOTHING_M = 1;

export async function readTerrain(file: Uint8Array, projection: Projection): Promise<Heightmap> {
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const image = await (await fromArrayBuffer(buffer)).getImage();
  const columns = image.getWidth();
  const rows = image.getHeight();
  const [west, south, east, north] = image.getBoundingBox() as [number, number, number, number];
  const halfLon = (east - west) / columns / 2;
  const halfLat = (north - south) / rows / 2;
  const northWest = projection.toLocal({ lat: north - halfLat, lon: west + halfLon });
  const southEast = projection.toLocal({ lat: south + halfLat, lon: east - halfLon });

  const rasters = await image.readRasters();
  const band = rasters[0];
  if (band === undefined || typeof band === "number") throw new Error("The GeoTIFF has no elevation band");

  return {
    columns,
    rows,
    minX: northWest.x,
    maxX: southEast.x,
    minZ: northWest.z,
    maxZ: southEast.z,
    values: smooth(band, columns, rows, MAX_SMOOTHING_M),
  };
}
