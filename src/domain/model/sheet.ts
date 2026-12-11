import type { Bounds, Vec2 } from "../geo/polygon.ts";
import { spotUnit } from "../geo/noise.ts";

export type Margins = {
  readonly north: number;
  readonly east: number;
  readonly south: number;
  readonly west: number;
};

export const SHEET_MARGINS: Margins = { north: 36, east: 36, south: 150, west: 36 };
export const SHEET_STEP_M = 8;
export const SHEET_DECKLE_M = 3;

export function sheetBounds(rect: Bounds, margins: Margins = SHEET_MARGINS): Bounds {
  return {
    minX: rect.minX - margins.west,
    maxX: rect.maxX + margins.east,
    minZ: rect.minZ - margins.north,
    maxZ: rect.maxZ + margins.south,
  };
}

export function marginStrip(rect: Bounds, margins: Margins = SHEET_MARGINS, inset = 8): Bounds {
  return {
    minX: rect.minX - margins.west + inset,
    maxX: rect.maxX + margins.east - inset,
    minZ: rect.maxZ + inset,
    maxZ: rect.maxZ + margins.south - inset,
  };
}

export function sheetOutline(
  rect: Bounds,
  margins: Margins = SHEET_MARGINS,
  step = SHEET_STEP_M,
  deckle = SHEET_DECKLE_M,
): Vec2[] {
  const { minX, maxX, minZ, maxZ } = sheetBounds(rect, margins);
  const sides: [Vec2, Vec2, Vec2][] = [
    [
      [minX, minZ],
      [maxX, minZ],
      [0, -1],
    ],
    [
      [maxX, minZ],
      [maxX, maxZ],
      [1, 0],
    ],
    [
      [maxX, maxZ],
      [minX, maxZ],
      [0, 1],
    ],
    [
      [minX, maxZ],
      [minX, minZ],
      [-1, 0],
    ],
  ];
  const outline: Vec2[] = [];
  for (const [[ax, az], [bx, bz], [nx, nz]] of sides) {
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.round(length / step));
    for (let index = 0; index < count; index += 1) {
      const t = index / count;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const push = index === 0 ? 0 : (spotUnit(x, z, 7) - 0.5) * deckle;
      outline.push([x + nx * push, z + nz * push]);
    }
  }
  return outline;
}
