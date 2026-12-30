import { pointKey, splitAtJunctions } from "../city/graph.ts";
import type { Street } from "../city/schema.ts";
import type { Ring, Vec2 } from "../geo/polygon.ts";
import type { Crossing } from "./crossings.ts";
import type { Facades } from "./facades.ts";
import type { Walkway } from "./network.ts";
import { isDriven, walkways } from "./ways.ts";

export const SIDEWALK = {
  gapM: 1,
  cornerReach: 3,
  straight: 0.2,
  crossingReachM: 8,
  crossingGapM: 8,
  facadeM: 0.5,
  settleM: 0.25,
  settleReachM: 5,
  settleTurns: 16,
  stepM: 2,
} as const;

export const WALKING_PART_M = 150;

const SETTLE_TURNS = Array.from({ length: SIDEWALK.settleTurns }, (_, turn): Vec2 => {
  const angle = (turn / SIDEWALK.settleTurns) * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)];
});

export function crossingStreet(index: number): number {
  return -1 - index;
}

type Piece = {
  readonly id: number;
  readonly line: readonly Vec2[];
  readonly width: number;
  readonly reach: number;
};

export type Spot = {
  readonly index: number;
  readonly piece: number;
  readonly segment: number;
  readonly t: number;
  readonly centre: Vec2;
  readonly unit: Vec2;
  readonly width: number;
};

type End = { readonly piece: number; readonly start: boolean; readonly angle: number; readonly unit: Vec2 };

type Cut = { readonly point: Vec2; readonly segment: number; readonly t: number };

const add = (a: Vec2, b: Vec2, scale = 1): Vec2 => [a[0] + b[0] * scale, a[1] + b[1] * scale];
const unitOf = (from: Vec2, to: Vec2): Vec2 => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
};
const left = ([x, z]: Vec2): Vec2 => [-z, x];
const right = ([x, z]: Vec2): Vec2 => [z, -x];
const cross = (a: Vec2, b: Vec2) => a[0] * b[1] - a[1] * b[0];

function corner(junction: Vec2, a: End, b: End, pieces: readonly Piece[]): Vec2 {
  const reachA = (pieces[a.piece] as Piece).reach;
  const reachB = (pieces[b.piece] as Piece).reach;
  const fromA = add(junction, left(a.unit), reachA);
  const fromB = add(junction, right(b.unit), reachB);
  const det = cross(a.unit, b.unit);
  const fallback = (): Vec2 => {
    const sum = add(left(a.unit), right(b.unit));
    const length = Math.hypot(...sum);
    const reach = Math.max(reachA, reachB);
    return length < SIDEWALK.straight ? fromA : add(junction, sum, reach / length);
  };
  if (Math.abs(det) < SIDEWALK.straight) return fallback();
  const t = cross([fromB[0] - fromA[0], fromB[1] - fromA[1]], b.unit) / det;
  const point = add(fromA, a.unit, t);
  const far = Math.hypot(point[0] - junction[0], point[1] - junction[1]);
  return far > SIDEWALK.cornerReach * Math.max(reachA, reachB) ? fallback() : point;
}

function offsetLine(line: readonly Vec2[], reach: number): Vec2[] {
  return line.slice(1, -1).map((point, index) => {
    const before = left(unitOf(line[index] as Vec2, point));
    const after = left(unitOf(point, line[index + 2] as Vec2));
    const sum = add(before, after);
    const length = Math.hypot(...sum);
    const normal: Vec2 = [sum[0] / length, sum[1] / length];
    const stretch = 1 / Math.max(0.5, normal[0] * before[0] + normal[1] * before[1]);
    return add(point, normal, reach * stretch);
  });
}

function nearestOn(line: readonly Vec2[], point: Vec2): { gap: number; segment: number; t: number } {
  let best = { gap: Infinity, segment: 0, t: 0 };
  for (let segment = 1; segment < line.length; segment += 1) {
    const [x0, z0] = line[segment - 1] as Vec2;
    const [x1, z1] = line[segment] as Vec2;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const t = Math.max(0, Math.min(1, ((point[0] - x0) * dx + (point[1] - z0) * dz) / (dx * dx + dz * dz)));
    const gap = Math.hypot(point[0] - x0 - dx * t, point[1] - z0 - dz * t);
    if (gap < best.gap) best = { gap, segment, t };
  }
  return best;
}

function withCuts(line: readonly Vec2[], cuts: readonly Cut[]): Vec2[] {
  const result: Vec2[] = [line[0] as Vec2];
  for (let segment = 1; segment < line.length; segment += 1) {
    const inside = cuts.filter((cut) => cut.segment === segment).sort((a, b) => a.t - b.t);
    result.push(...inside.map((cut) => cut.point), line[segment] as Vec2);
  }
  return result;
}

function densify(line: readonly Vec2[]): Vec2[] {
  const dense: Vec2[] = [line[0] as Vec2];
  for (let index = 1; index < line.length; index += 1) {
    const from = line[index - 1] as Vec2;
    const to = line[index] as Vec2;
    const parts = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / SIDEWALK.stepM);
    for (let part = 1; part <= parts; part += 1)
      dense.push(
        part === parts
          ? to
          : [from[0] + ((to[0] - from[0]) * part) / parts, from[1] + ((to[1] - from[1]) * part) / parts],
      );
  }
  return dense;
}

function layout(streets: readonly Street[], walled: Ring) {
  const driven: Street[] = [];
  const others: Street[] = [];
  for (const street of streets) (isDriven(street, walled) ? driven : others).push(street);
  const split = splitAtJunctions([...driven.map(({ line }) => line), ...others.map(({ line }) => line)]);
  const pieces: Piece[] = driven.flatMap((street, index) =>
    (split[index] as Vec2[][])
      .filter((line) => pointKey(line[0] as Vec2) !== pointKey(line.at(-1) as Vec2))
      .map((line) => ({ id: street.id, line, width: street.width, reach: street.width / 2 + SIDEWALK.gapM })),
  );
  return { driven, others, split, pieces };
}

function spotsOn(pieces: readonly Piece[], crossings: readonly Crossing[]): Spot[] {
  const spots: Spot[] = [];
  crossings.forEach((crossing, index) => {
    let best = { gap: Infinity, piece: -1, segment: 0, t: 0 };
    pieces.forEach(({ line }, piece) => {
      const near = nearestOn(line, crossing.point);
      if (near.gap < best.gap) best = { ...near, piece };
    });
    if (best.gap > SIDEWALK.crossingReachM) return;
    const { line, width } = pieces[best.piece] as Piece;
    const from = line[best.segment - 1] as Vec2;
    const to = line[best.segment] as Vec2;
    const unit = unitOf(from, to);
    const centre = add(from, unit, Math.hypot(to[0] - from[0], to[1] - from[1]) * best.t);
    const twin = spots.some(
      (spot) =>
        spot.piece === best.piece &&
        Math.hypot(spot.centre[0] - centre[0], spot.centre[1] - centre[1]) < SIDEWALK.crossingGapM,
    );
    if (!twin)
      spots.push({ index, piece: best.piece, segment: best.segment, t: best.t, centre, unit, width });
  });
  return spots;
}

export function crossingSpots(
  streets: readonly Street[],
  walled: Ring,
  crossings: readonly Crossing[],
): Spot[] {
  return spotsOn(layout(streets, walled).pieces, crossings);
}

export function sidewalks(
  streets: readonly Street[],
  walled: Ring,
  crossings: readonly Crossing[],
  ground: (x: number, z: number) => number,
  facades?: Facades,
): Walkway[] {
  const { driven, others, split, pieces } = layout(streets, walled);
  const settle = (point: Vec2): Vec2 => {
    if (facades === undefined || facades.clear(point, SIDEWALK.facadeM)) return point;
    const rings = SIDEWALK.settleReachM / SIDEWALK.settleM;
    const lack = facades.lack(point, SIDEWALK.facadeM);
    for (let ring = Math.max(1, Math.floor(lack / SIDEWALK.settleM)); ring <= rings; ring += 1)
      for (const [dx, dz] of SETTLE_TURNS) {
        const reach = ring * SIDEWALK.settleM;
        const moved: Vec2 = [point[0] + dx * reach, point[1] + dz * reach];
        if (facades.clear(moved, SIDEWALK.facadeM)) return moved;
      }
    return point;
  };
  const fit = (line: readonly Vec2[]): Vec2[] =>
    facades === undefined ? [...line] : densify(line).map(settle);

  const ends = new Map<string, End[]>();
  pieces.forEach(({ line }, piece) => {
    for (const start of [true, false]) {
      const junction = (start ? line[0] : line.at(-1)) as Vec2;
      const unit = unitOf(junction, (start ? line[1] : line.at(-2)) as Vec2);
      const list = ends.get(pointKey(junction)) ?? [];
      list.push({ piece, start, angle: Math.atan2(unit[1], unit[0]), unit });
      ends.set(pointKey(junction), list);
    }
  });
  for (const list of ends.values()) list.sort((a, b) => a.angle - b.angle);

  const corners = new Map<string, Vec2>();
  const sideAt = (junction: Vec2, piece: number, start: boolean, onLeft: boolean): Vec2 => {
    const list = ends.get(pointKey(junction)) as End[];
    const index = list.findIndex((end) => end.piece === piece && end.start === start);
    const own = list[index] as End;
    const reach = (pieces[piece] as Piece).reach;
    if (list.length === 1) return add(junction, onLeft ? left(own.unit) : right(own.unit), reach);
    const sector = onLeft ? index : (index - 1 + list.length) % list.length;
    const key = `${pointKey(junction)}#${String(sector)}`;
    const known = corners.get(key);
    if (known !== undefined) return known;
    const point = corner(junction, list[sector] as End, list[(sector + 1) % list.length] as End, pieces);
    corners.set(key, point);
    return point;
  };

  const cuts = pieces.map(() => ({ left: [] as Cut[], right: [] as Cut[] }));
  const crossingWays = spotsOn(pieces, crossings).map(
    ({ index, piece, segment, t, centre, unit }): Walkway => {
      const { reach } = pieces[piece] as Piece;
      const onLeft = add(centre, left(unit), reach);
      const onRight = add(centre, right(unit), reach);
      const cut = cuts[piece] as { left: Cut[]; right: Cut[] };
      cut.left.push({ point: onLeft, segment, t });
      cut.right.push({ point: onRight, segment, t });
      return { id: crossingStreet(index), kind: "footway", line: [settle(onLeft), settle(onRight)] };
    },
  );

  const walks: Walkway[] = pieces.flatMap(({ id, line, reach }, piece): Walkway[] => {
    const first = line[0] as Vec2;
    const last = line.at(-1) as Vec2;
    const pieceCuts = cuts[piece] as { left: Cut[]; right: Cut[] };
    const leftLine = [
      sideAt(first, piece, true, true),
      ...offsetLine(line, reach),
      sideAt(last, piece, false, false),
    ];
    const rightLine = [
      sideAt(first, piece, true, false),
      ...offsetLine(line, -reach),
      sideAt(last, piece, false, true),
    ];
    return [
      { id, kind: "footway", line: fit(withCuts(leftLine, pieceCuts.left)) },
      { id, kind: "footway", line: fit(withCuts(rightLine, pieceCuts.right)) },
    ];
  });

  const attach = (point: Vec2, next: Vec2): Vec2 => {
    const list = ends.get(pointKey(point));
    if (list === undefined) return point;
    const unit = unitOf(point, next);
    const angle = Math.atan2(unit[1], unit[0]);
    const after = list.findIndex((end) => end.angle > angle);
    const own = list[after < 0 ? 0 : after] as End;
    const onLeft = list.length === 1 ? cross(own.unit, unit) > 0 : false;
    if (list.length === 1) return sideAt(point, own.piece, own.start, onLeft);
    const previous = list[((after < 0 ? 0 : after) - 1 + list.length) % list.length] as End;
    return sideAt(point, previous.piece, previous.start, true);
  };
  const footways = walkways(
    others.flatMap((street, index) =>
      (split[driven.length + index] as Vec2[][]).map((line) => ({ ...street, line })),
    ),
    ground,
  ).map((way) => {
    const line = [...way.line];
    line[0] = attach(line[0] as Vec2, line[1] as Vec2);
    line[line.length - 1] = attach(line.at(-1) as Vec2, line.at(-2) as Vec2);
    return { ...way, line: way.height === undefined ? fit(line) : line };
  });

  return [...walks, ...crossingWays, ...footways];
}
