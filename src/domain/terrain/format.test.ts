import { describe, expect, it } from "vitest";
import { TERRAIN_HEADER_BYTES, decodeTerrain, encodeTerrain } from "./format.ts";
import type { Heightmap } from "./heightmap.ts";

const map: Heightmap = {
  columns: 3,
  rows: 2,
  minX: -100.5,
  maxX: 120.25,
  minZ: -300,
  maxZ: 400.75,
  values: [222, 222.4, 230.1, 265, 268.3, 223.7],
};

describe("terrain file", () => {
  it("reads back the grid and the heights to the decimetre", () => {
    const decoded = decodeTerrain(encodeTerrain(map));
    expect(decoded).toMatchObject({
      columns: 3,
      rows: 2,
      minX: -100.5,
      maxX: 120.25,
      minZ: -300,
      maxZ: 400.75,
    });
    Array.from(decoded.values).forEach((value, index) => {
      expect(value).toBeCloseTo(map.values[index] as number, 4);
    });
  });

  it("rejects files that are not terrain, from another version or cut short", () => {
    const buffer = encodeTerrain(map);
    const wrongMagic = buffer.slice(0);
    new Uint8Array(wrongMagic)[0] = 0;
    expect(() => decodeTerrain(wrongMagic)).toThrow("Not a terrain file");

    const wrongVersion = buffer.slice(0);
    new DataView(wrongVersion).setUint16(4, 9, true);
    expect(() => decodeTerrain(wrongVersion)).toThrow("Unsupported terrain version 9");

    expect(() => decodeTerrain(buffer.slice(0, TERRAIN_HEADER_BYTES + 4))).toThrow("Truncated terrain file");
  });
});
