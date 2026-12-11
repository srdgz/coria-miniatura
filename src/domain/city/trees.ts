import { bounds, pointInRing, type Line, type Ring, type Vec2 } from "../geo/polygon.ts";
import { spotUnit } from "../geo/noise.ts";
import type { GreenArea } from "./schema.ts";

export type TreeKind = "single" | "row" | "wood" | "orchard";

export type TreeSpot = {
  readonly x: number;
  readonly z: number;
  readonly size: number;
  readonly kind: TreeKind;
};

export const TREE_ROW_STEP_M = 7;
export const WOOD_STEP_M = 11;
export const WOOD_JITTER_M = 3;
export const ORCHARD_STEP_M = 8;

function sized(x: number, z: number, kind: TreeKind, smallest: number, spread: number): TreeSpot {
  return { x, z, kind, size: smallest + spotUnit(x, z) * spread };
}

export function alongLine(line: Line, step: number): Vec2[] {
  const points: Vec2[] = [];
  let carried = 0;
  for (let index = 1; index < line.length; index += 1) {
    const [ax, az] = line[index - 1] as Vec2;
    const [bx, bz] = line[index] as Vec2;
    const length = Math.hypot(bx - ax, bz - az);
    let offset = carried;
    while (offset <= length) {
      const t = length === 0 ? 0 : offset / length;
      points.push([ax + (bx - ax) * t, az + (bz - az) * t]);
      offset += step;
    }
    carried = offset - length;
  }
  return points;
}

function grove(ring: Ring, kind: "wood" | "orchard"): TreeSpot[] {
  const box = bounds(ring);
  const step = kind === "wood" ? WOOD_STEP_M : ORCHARD_STEP_M;
  const spots: TreeSpot[] = [];
  for (let x = Math.ceil(box.minX / step) * step; x <= box.maxX; x += step) {
    for (let z = Math.ceil(box.minZ / step) * step; z <= box.maxZ; z += step) {
      const jitter = kind === "wood" ? WOOD_JITTER_M : 0;
      const point: Vec2 = [
        x + (spotUnit(x, z, 1) - 0.5) * 2 * jitter,
        z + (spotUnit(x, z, 2) - 0.5) * 2 * jitter,
      ];
      if (!pointInRing(point, ring)) continue;
      spots.push(kind === "wood" ? sized(...point, kind, 0.9, 0.5) : sized(...point, kind, 0.55, 0.2));
    }
  }
  return spots;
}

export function treeSpots(nature: {
  readonly trees: readonly Vec2[];
  readonly treeRows: readonly Line[];
  readonly green: readonly GreenArea[];
}): TreeSpot[] {
  return [
    ...nature.trees.map(([x, z]) => sized(x, z, "single", 0.8, 0.4)),
    ...nature.treeRows.flatMap((row) =>
      alongLine(row, TREE_ROW_STEP_M).map(([x, z]) => sized(x, z, "row", 0.7, 0.2)),
    ),
    ...nature.green.flatMap((area) =>
      area.kind === "wood" || area.kind === "orchard" ? grove(area.ring, area.kind) : [],
    ),
  ];
}
