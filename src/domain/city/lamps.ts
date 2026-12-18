import { distance, pointInRing, type Line, type Vec2 } from "../geo/polygon.ts";

export function lampSpots(lines: readonly Line[], spacing: number): Vec2[] {
  const spots: Vec2[] = [];
  const cell = spacing;
  const grid = new Map<string, Vec2[]>();
  const key = (x: number, z: number) => `${String(Math.floor(x / cell))}:${String(Math.floor(z / cell))}`;
  const crowded = (point: Vec2) => {
    const [x, z] = point;
    for (let dx = -1; dx <= 1; dx += 1)
      for (let dz = -1; dz <= 1; dz += 1)
        for (const other of grid.get(key(x + dx * cell, z + dz * cell)) ?? [])
          if (distance(point, other) < spacing * 0.75) return true;
    return false;
  };
  const place = (point: Vec2) => {
    if (crowded(point)) return;
    spots.push(point);
    const slot = key(...point);
    grid.set(slot, [...(grid.get(slot) ?? []), point]);
  };
  for (const line of lines) {
    let carried = spacing / 2;
    for (let index = 0; index < line.length - 1; index += 1) {
      const from = line[index] as Vec2;
      const to = line[index + 1] as Vec2;
      const length = distance(from, to);
      let along = carried;
      while (along <= length) {
        const t = along / length;
        place([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
        along += spacing;
      }
      carried = along - length;
    }
  }
  return spots;
}

export type LampStreet = {
  readonly line: Line;
  readonly width: number;
  readonly name?: string | undefined;
  readonly kind: string;
};

export type Lamp = {
  readonly kind: "post" | "wall";
  readonly position: Vec2;
  readonly facing: number;
};

export const WALL_REACH_M = 4;
export const KERB_OUT_M = 0.3;
export const KERB_INSET_M = 0.4;
export const PAVEMENT_M = 1.5;
const WIDE_KINDS: ReadonlySet<string> = new Set(["primary", "secondary"]);

type Nearest = { readonly point: Vec2; readonly gap: number; readonly direction: Vec2 };

function nearestOnSegment(point: Vec2, from: Vec2, to: Vec2): Nearest {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const span = dx * dx + dz * dz;
  const t =
    span === 0 ? 0 : Math.min(1, Math.max(0, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dz) / span));
  const near: Vec2 = [from[0] + dx * t, from[1] + dz * t];
  const length = Math.sqrt(span) || 1;
  return { point: near, gap: distance(point, near), direction: [dx / length, dz / length] };
}

function nearestOnLine(point: Vec2, line: Line): Nearest {
  let best = nearestOnSegment(point, line[0] as Vec2, line[1] as Vec2);
  for (let index = 2; index < line.length; index += 1) {
    const candidate = nearestOnSegment(point, line[index - 1] as Vec2, line[index] as Vec2);
    if (candidate.gap < best.gap) best = candidate;
  }
  return best;
}

function nearestOnRings(point: Vec2, rings: readonly (readonly Vec2[])[]): Nearest | null {
  let best: Nearest | null = null;
  for (const ring of rings) {
    for (let index = 0; index < ring.length; index += 1) {
      const candidate = nearestOnSegment(point, ring[index] as Vec2, ring[(index + 1) % ring.length] as Vec2);
      if (best === null || candidate.gap < best.gap) best = candidate;
    }
  }
  return best;
}

function heading(from: Vec2, to: Vec2): number {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}

export function placeLamps(
  streets: readonly LampStreet[],
  facades: readonly (readonly Vec2[])[],
  spacing: number,
  traffic: readonly LampStreet[] = [],
): Lamp[] {
  return lampSpots(
    streets.map((street) => street.line),
    spacing,
  ).flatMap((spot, index): Lamp[] => {
    const { street, along } = streets
      .map((candidate) => ({ street: candidate, along: nearestOnLine(spot, candidate.line) }))
      .reduce((best, candidate) => (candidate.along.gap < best.along.gap ? candidate : best));
    const half = street.width / 2;
    const wide = WIDE_KINDS.has(street.kind) || (street.name ?? "").startsWith("Plaza");
    const facade = wide ? null : nearestOnRings(spot, facades);
    if (facade !== null && facade.gap <= half + WALL_REACH_M)
      return [{ kind: "wall", position: facade.point, facing: heading(facade.point, spot) }];
    const [dx, dz] = along.direction;
    const driven = traffic.some((other) => other.line === street.line);
    const reach = driven ? half + KERB_OUT_M : Math.max(0, half - KERB_INSET_M);
    const sides = index % 2 === 0 ? [1, -1] : [-1, 1];
    const position = sides
      .map((side): Vec2 => [spot[0] - dz * reach * side, spot[1] + dx * reach * side])
      .find(
        (point) =>
          traffic.every(
            (other) =>
              other.line === street.line ||
              nearestOnLine(point, other.line).gap >= other.width / 2 + PAVEMENT_M,
          ) && !facades.some((ring) => pointInRing(point, ring)),
      );
    return position === undefined ? [] : [{ kind: "post", position, facing: heading(position, along.point) }];
  });
}
