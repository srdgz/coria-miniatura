import { distanceToSegment, pointInRing, type Ring, type Vec2 } from "../geo/polygon.ts";

export const FACADE_CELL_M = 10;

export type Facades = { readonly clear: (point: Vec2, margin: number) => boolean };

const cellOf = (value: number) => Math.floor(value / FACADE_CELL_M);

export function facadeIndex(rings: readonly Ring[]): Facades {
  const cells = new Map<string, Set<number>>();
  rings.forEach((ring, index) => {
    const xs = ring.map(([x]) => x);
    const zs = ring.map(([, z]) => z);
    for (let x = cellOf(Math.min(...xs)); x <= cellOf(Math.max(...xs)); x += 1)
      for (let z = cellOf(Math.min(...zs)); z <= cellOf(Math.max(...zs)); z += 1) {
        const key = `${String(x)}:${String(z)}`;
        cells.set(key, (cells.get(key) ?? new Set()).add(index));
      }
  });
  const near = (point: Vec2) => {
    const found = new Set<number>();
    for (let dx = -1; dx <= 1; dx += 1)
      for (let dz = -1; dz <= 1; dz += 1)
        for (const index of cells.get(`${String(cellOf(point[0]) + dx)}:${String(cellOf(point[1]) + dz)}`) ??
          [])
          found.add(index);
    return [...found].map((index) => rings[index] as Ring);
  };
  return {
    clear: (point, margin) =>
      near(point).every(
        (ring) =>
          !pointInRing(point, ring) &&
          ring.every(
            (start, index) =>
              distanceToSegment(point, start, ring[(index + 1) % ring.length] as Vec2) >= margin,
          ),
      ),
  };
}
