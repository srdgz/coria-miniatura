import { decodeHeights, encodeHeights, type Heightmap } from "./heightmap.ts";

export const TERRAIN_MAGIC = "CORT";
export const TERRAIN_VERSION = 1;
export const TERRAIN_HEADER_BYTES = 32;

export function encodeTerrain(map: Heightmap): ArrayBuffer {
  const buffer = new ArrayBuffer(TERRAIN_HEADER_BYTES + map.columns * map.rows * 2);
  const view = new DataView(buffer);
  for (let index = 0; index < TERRAIN_MAGIC.length; index += 1)
    view.setUint8(index, TERRAIN_MAGIC.charCodeAt(index));
  view.setUint16(4, TERRAIN_VERSION, true);
  view.setUint16(6, map.columns, true);
  view.setUint16(8, map.rows, true);
  view.setFloat32(12, map.minX, true);
  view.setFloat32(16, map.maxX, true);
  view.setFloat32(20, map.minZ, true);
  view.setFloat32(24, map.maxZ, true);
  new Uint16Array(buffer, TERRAIN_HEADER_BYTES).set(encodeHeights(map.values));
  return buffer;
}

export function decodeTerrain(buffer: ArrayBuffer): Heightmap {
  const view = new DataView(buffer);
  const magic = String.fromCharCode(...new Uint8Array(buffer, 0, 4));
  if (magic !== TERRAIN_MAGIC) throw new Error("Not a terrain file");
  const version = view.getUint16(4, true);
  if (version !== TERRAIN_VERSION) throw new Error(`Unsupported terrain version ${String(version)}`);
  const columns = view.getUint16(6, true);
  const rows = view.getUint16(8, true);
  if (buffer.byteLength !== TERRAIN_HEADER_BYTES + columns * rows * 2)
    throw new Error("Truncated terrain file");
  return {
    columns,
    rows,
    minX: view.getFloat32(12, true),
    maxX: view.getFloat32(16, true),
    minZ: view.getFloat32(20, true),
    maxZ: view.getFloat32(24, true),
    values: decodeHeights(new Uint16Array(buffer, TERRAIN_HEADER_BYTES, columns * rows)),
  };
}
