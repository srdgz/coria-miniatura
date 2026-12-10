import { bboxCenter, createProjection, projectBbox, type Bbox, type Rect } from "../geo/projection.ts";

export const WALLED_BBOX: Bbox = { south: 39.9814, west: -6.5386, north: 39.9846, east: -6.5342 };

export const MODEL_BBOX: Bbox = { south: 39.979, west: -6.541, north: 39.9862, east: -6.532 };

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

export function modelBase(): ModelBase {
  const rect = projectBbox(MODEL_BBOX, projection);
  return {
    rect,
    width: rect.maxX - rect.minX,
    depth: rect.maxZ - rect.minZ,
    centerX: (rect.minX + rect.maxX) / 2,
    centerZ: (rect.minZ + rect.maxZ) / 2,
    thickness: BASE_THICKNESS_M,
  };
}
