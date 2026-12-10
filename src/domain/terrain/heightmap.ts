import type { Ring, Vec2 } from "../geo/polygon.ts";
import { centroid } from "../geo/polygon.ts";

export type HeightmapGrid = {
  readonly columns: number;
  readonly rows: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
};

export type Heightmap = HeightmapGrid & { readonly values: ArrayLike<number> };

function value(map: Heightmap, column: number, row: number): number {
  const c = Math.min(map.columns - 1, Math.max(0, column));
  const r = Math.min(map.rows - 1, Math.max(0, row));
  return map.values[r * map.columns + c] as number;
}

export function sampleHeight(map: Heightmap, x: number, z: number): number {
  const u = ((x - map.minX) / (map.maxX - map.minX)) * (map.columns - 1);
  const v = ((z - map.minZ) / (map.maxZ - map.minZ)) * (map.rows - 1);
  const cu = Math.min(map.columns - 1, Math.max(0, u));
  const cv = Math.min(map.rows - 1, Math.max(0, v));
  const c0 = Math.floor(cu);
  const r0 = Math.floor(cv);
  const fu = cu - c0;
  const fv = cv - r0;
  const top = value(map, c0, r0) * (1 - fu) + value(map, c0 + 1, r0) * fu;
  const bottom = value(map, c0, r0 + 1) * (1 - fu) + value(map, c0 + 1, r0 + 1) * fu;
  return top * (1 - fv) + bottom * fv;
}

export function lowestUnder(map: Heightmap, ring: Ring): number {
  const points: Vec2[] = [...ring, centroid(ring)];
  return Math.min(...points.map(([x, z]) => sampleHeight(map, x, z)));
}

export function blur(values: ArrayLike<number>, columns: number, rows: number): Float64Array {
  const at = (column: number, row: number) =>
    values[
      Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))
    ] as number;
  const horizontal = new Float64Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      horizontal[row * columns + column] =
        (at(column - 1, row) + 2 * at(column, row) + at(column + 1, row)) / 4;
    }
  }
  const result = new Float64Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const up = horizontal[Math.max(0, row - 1) * columns + column] as number;
      const down = horizontal[Math.min(rows - 1, row + 1) * columns + column] as number;
      result[row * columns + column] = (up + 2 * (horizontal[row * columns + column] as number) + down) / 4;
    }
  }
  return result;
}

export const HEIGHT_SCALE = 0.1;

export function encodeHeights(values: ArrayLike<number>): Uint16Array {
  return Uint16Array.from({ length: values.length }, (_, index) =>
    Math.round((values[index] as number) / HEIGHT_SCALE),
  );
}

export function decodeHeights(encoded: Uint16Array): Float32Array {
  return Float32Array.from(encoded, (raw) => raw * HEIGHT_SCALE);
}

export function heightRange(values: ArrayLike<number>): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (let index = 0; index < values.length; index += 1) {
    const height = values[index] as number;
    min = Math.min(min, height);
    max = Math.max(max, height);
  }
  return { min, max };
}

export function smooth(
  values: ArrayLike<number>,
  columns: number,
  rows: number,
  maxChange: number,
): Float64Array {
  const blurred = blur(values, columns, rows);
  return blurred.map((value, index) => {
    const original = values[index] as number;
    return Math.min(original + maxChange, Math.max(original - maxChange, value));
  });
}
