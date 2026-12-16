import { bboxCenter, createProjection, projectBbox, type Bbox, type Rect } from "../geo/projection.ts";

export const WALLED_BBOX: Bbox = { south: 39.9814, west: -6.5386, north: 39.9846, east: -6.5342 };

export const MODEL_BBOX: Bbox = { south: 39.9755, west: -6.541, north: 39.9855, east: -6.532 };

export const ALAGON_SOUTH_BANK_LAT = 39.9764;

export const CORIA_TIME_ZONE = "Europe/Madrid";

export const ALAGON_HEARD_AT = { x: -51, z: 450 } as const;

export const ORIGIN = bboxCenter(WALLED_BBOX);

export const projection = createProjection(ORIGIN);

export type ModelBase = {
  readonly rect: Rect;
  readonly width: number;
  readonly depth: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly thickness: number;
};

export const BASE_THICKNESS_M = 14;

const rect = projectBbox(MODEL_BBOX, projection);

const MODEL_BASE: ModelBase = {
  rect,
  width: rect.maxX - rect.minX,
  depth: rect.maxZ - rect.minZ,
  centerX: (rect.minX + rect.maxX) / 2,
  centerZ: (rect.minZ + rect.maxZ) / 2,
  thickness: BASE_THICKNESS_M,
};

export function modelBase(): ModelBase {
  return MODEL_BASE;
}

export const DATUM_MARGIN_M = 2;

export function groundDatum(lowestTerrain: number): number {
  return Math.floor(lowestTerrain) - DATUM_MARGIN_M;
}

export type Disc = { readonly centerX: number; readonly centerZ: number; readonly radius: number };

export const MODEL_DISC: Disc = { centerX: -15, centerZ: 100, radius: 330 };

export function discBounds(disc: Disc): Rect {
  return {
    minX: disc.centerX - disc.radius,
    maxX: disc.centerX + disc.radius,
    minZ: disc.centerZ - disc.radius,
    maxZ: disc.centerZ + disc.radius,
  };
}

export function insideDisc(disc: Disc, [x, z]: readonly [number, number], inset = 0): boolean {
  return Math.hypot(x - disc.centerX, z - disc.centerZ) <= disc.radius - inset;
}

export function allInsideDisc(
  disc: Disc,
  points: readonly (readonly [number, number])[],
  inset = 0,
): boolean {
  return points.length > 0 && points.every((point) => insideDisc(disc, point, inset));
}
