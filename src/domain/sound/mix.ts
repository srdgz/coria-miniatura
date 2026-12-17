export type Point = readonly [x: number, y: number, z: number];

export type Falloff = { readonly level: number; readonly nearM: number; readonly rolloff: number };

export function gainAt(distance: number, { level, nearM, rolloff }: Falloff): number {
  return (level * nearM) / (nearM + rolloff * Math.max(0, distance - nearM));
}

export type Zone = { readonly innerM: number; readonly outerM: number };

export function zoneFade(distance: number, { innerM, outerM }: Zone): number {
  if (distance <= innerM) return 1;
  if (distance >= outerM) return 0;
  return (outerM - distance) / (outerM - innerM);
}

export function groundDistance([ax, , az]: Point, [bx, , bz]: Point): number {
  return Math.hypot(bx - ax, bz - az);
}

export function distanceBetween([ax, ay, az]: Point, [bx, by, bz]: Point): number {
  return Math.hypot(bx - ax, by - ay, bz - az);
}

export function panTowards(listener: Point, right: Point, source: Point, width: number): number {
  const length = distanceBetween(listener, source);
  if (length === 0) return 0;
  const [lx, ly, lz] = listener;
  const [sx, sy, sz] = source;
  const [rx, ry, rz] = right;
  const side = ((sx - lx) * rx + (sy - ly) * ry + (sz - lz) * rz) / length;
  return Math.min(1, Math.max(-1, side)) * width;
}

export function loudestOf(listener: Point, sources: readonly Point[], falloff: Falloff): number {
  return sources.reduce(
    (loudest, source) => Math.max(loudest, gainAt(distanceBetween(listener, source), falloff)),
    0,
  );
}

export function nearestOf(listener: Point, sources: readonly Point[]): Point | null {
  return sources.reduce<Point | null>(
    (best, source) =>
      best === null || distanceBetween(listener, source) < distanceBetween(listener, best) ? source : best,
    null,
  );
}

export type Swell = { readonly hush: number; readonly level: number; readonly zone: Zone };

export function swellAt(distance: number, { hush, level, zone }: Swell): number {
  return hush + (level - hush) * zoneFade(distance, zone);
}
