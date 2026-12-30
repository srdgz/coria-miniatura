import { bounds, distanceToSegment, pointInRing, type Bounds, type Ring, type Vec2 } from "../geo/polygon.ts";

export const FACADE_CELL_M = 10;

export type Facades = {
  readonly clear: (point: Vec2, margin: number) => boolean;
  readonly lack: (point: Vec2, margin: number) => number;
};

type Facade = { readonly ring: Ring; readonly box: Bounds };

const CELLS_WIDE = 100_000;
const cellOf = (value: number) => Math.floor(value / FACADE_CELL_M);
const cellKey = (x: number, z: number) => x * CELLS_WIDE + z;

function apart({ minX, maxX, minZ, maxZ }: Bounds, [x, z]: Vec2, margin: number): boolean {
  return x < minX - margin || x > maxX + margin || z < minZ - margin || z > maxZ + margin;
}

function free({ ring, box }: Facade, point: Vec2, margin: number): boolean {
  if (apart(box, point, margin)) return true;
  return (
    !pointInRing(point, ring) &&
    ring.every(
      (start, index) => distanceToSegment(point, start, ring[(index + 1) % ring.length] as Vec2) >= margin,
    )
  );
}

function shortfall({ ring, box }: Facade, point: Vec2, margin: number): number {
  if (apart(box, point, margin)) return 0;
  let gap = Infinity;
  ring.forEach((start, index) => {
    gap = Math.min(gap, distanceToSegment(point, start, ring[(index + 1) % ring.length] as Vec2));
  });
  return Math.max(0, pointInRing(point, ring) ? margin + gap : margin - gap);
}

export function facadeIndex(rings: readonly Ring[]): Facades {
  const cells = new Map<number, Facade[]>();
  for (const ring of rings) {
    const box = bounds(ring);
    const facade = { ring, box };
    for (let x = cellOf(box.minX) - 1; x <= cellOf(box.maxX) + 1; x += 1)
      for (let z = cellOf(box.minZ) - 1; z <= cellOf(box.maxZ) + 1; z += 1) {
        const key = cellKey(x, z);
        const near = cells.get(key);
        if (near === undefined) cells.set(key, [facade]);
        else near.push(facade);
      }
  }
  const near = ([x, z]: Vec2) => cells.get(cellKey(cellOf(x), cellOf(z))) ?? [];
  return {
    clear: (point, margin) => near(point).every((facade) => free(facade, point, margin)),
    lack: (point, margin) => Math.max(0, ...near(point).map((facade) => shortfall(facade, point, margin))),
  };
}
