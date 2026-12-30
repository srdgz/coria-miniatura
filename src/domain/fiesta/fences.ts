import {
  bounds,
  densify,
  distance,
  distanceToSegment,
  pointInRing,
  simplifyLine,
  type Line,
  type Ring,
  type Vec2,
} from "../geo/polygon.ts";
import { sampleAt, type Path } from "../life/route.ts";

export const FENCE = {
  openM: 6,
  besideM: 2.7,
  clearM: 1.2,
  straightM: 12,
  leastM: 1.2,
  againstM: 0.3,
  stepM: 0.5,
  smoothM: 3,
  toleranceM: 0.1,
  shortOfEndM: 7,
} as const;

export type Yard = { readonly at: Vec2; readonly radiusM: number; readonly shut: Line };

export const CAVA: Yard = {
  at: [-12, -123],
  radiusM: 15.5,
  shut: [
    [-1, -134.1],
    [-4.05, -128.3],
  ],
};

export const MIRADOR: Line = [
  [-36.28, 92.13],
  [-29, 92.8],
  [-22, 93],
  [-10, 91.2],
  [-0.13, 86.78],
];

export const CATHEDRAL: readonly Line[] = [
  [
    [-94.3, 67.8],
    [-93.2, 70.1],
  ],
  [
    [-86.8, 84.1],
    [-85.7, 86.4],
  ],
];

export const LASTING: readonly Line[] = [MIRADOR, ...CATHEDRAL];

export type FenceSite = {
  readonly route: Path;
  readonly solids: readonly Line[];
  readonly until: Vec2;
  readonly yards: readonly Yard[];
  readonly shows: (point: Vec2) => boolean;
};

type Segment = readonly [Vec2, Vec2];

type Look = { readonly wall: Vec2 | undefined; readonly beside: Vec2 };

function hit([px, pz]: Vec2, [dx, dz]: Vec2, [[ax, az], [bx, bz]]: Segment): number {
  const ex = bx - ax;
  const ez = bz - az;
  const det = ex * dz - ez * dx;
  const t = (ex * (az - pz) - ez * (ax - px)) / det;
  const u = (dx * (az - pz) - dz * (ax - px)) / det;
  return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
}

function near(solids: readonly Line[], points: readonly Vec2[]): Segment[] {
  const box = bounds(points);
  const reach = FENCE.openM;
  return solids.flatMap((line) =>
    line.slice(1).flatMap((to, index): Segment[] => {
      const from = line[index] as Vec2;
      const own = bounds([from, to]);
      const apart =
        own.minX > box.maxX + reach ||
        own.maxX < box.minX - reach ||
        own.minZ > box.maxZ + reach ||
        own.maxZ < box.minZ - reach;
      return apart ? [] : [[from, to]];
    }),
  );
}

function spots({ route, until, shows }: FenceSite): { point: Vec2; along: number }[] {
  const all = Array.from({ length: Math.floor(route.length / FENCE.stepM) }, (_, index) => {
    const along = index * FENCE.stepM;
    const [x, , z] = sampleAt(route, along).position;
    return { along, point: [x, z] as Vec2 };
  });
  let end = 0;
  all.forEach(({ point }, index) => {
    if (distance(point, until) < distance((all[end] as { point: Vec2 }).point, until)) end = index;
  });
  return all
    .slice(0, end + 1)
    .filter(({ point }) => shows(point) && distance(point, until) >= FENCE.shortOfEndM);
}

function wayAt(route: Path, along: number): Vec2 {
  const [ax, , az] = sampleAt(route, Math.max(0, along - FENCE.smoothM)).position;
  const [bx, , bz] = sampleAt(route, Math.min(route.length - FENCE.stepM, along + FENCE.smoothM)).position;
  const length = Math.hypot(bx - ax, bz - az);
  return [(bx - ax) / length, (bz - az) / length];
}

export function routeFences(site: FenceSite): Vec2[][] {
  const walked = spots(site);
  const track = walked.map(({ point }) => point);
  if (track.length < 2) return [];
  const segments = near(site.solids, track);
  const fromTrack = (from: Vec2, to: Vec2) =>
    Math.min(...track.map((point) => distanceToSegment(point, from, to)));

  const close = (looks: readonly Look[], before: Vec2 | undefined, after: Vec2 | undefined): Vec2[] => {
    if (
      before !== undefined &&
      after !== undefined &&
      distance(before, after) <= FENCE.straightM &&
      fromTrack(before, after) >= FENCE.clearM
    )
      return [before, after];
    const middle = looks
      .map(({ beside }) => beside)
      .filter((point) => fromTrack(point, point) >= FENCE.besideM - FENCE.toleranceM);
    return simplifyLine(
      [...(before ? [before] : []), ...middle, ...(after ? [after] : [])],
      FENCE.toleranceM,
    );
  };

  const inYard = (line: Line) => {
    const middle = line[Math.floor(line.length / 2)] as Vec2;
    return site.yards.some(({ at, radiusM }) => distance(middle, at) < radiusM);
  };

  const againstHouse = (line: Line) =>
    densify(line, FENCE.stepM).every((point) =>
      segments.some(([a, b]) => distanceToSegment(point, a, b) < FENCE.againstM),
    );

  const sides = [1, -1].flatMap((side) => {
    const looks = walked.map(({ point, along }): Look => {
      const [dx, dz] = wayAt(site.route, along);
      const out: Vec2 = [-dz * side, dx * side];
      const gap = Math.min(...segments.map((segment) => hit(point, out, segment)));
      const reach = (far: number): Vec2 => [point[0] + out[0] * far, point[1] + out[1] * far];
      return {
        wall: gap <= FENCE.openM ? reach(gap) : undefined,
        beside: reach(FENCE.besideM),
      };
    });
    const fences: Vec2[][] = [];
    let first = 0;
    for (let index = 0; index <= looks.length; index += 1) {
      if (index < looks.length && looks[index]?.wall === undefined) continue;
      if (index > first)
        fences.push(close(looks.slice(first, index), looks[first - 1]?.wall, looks[index]?.wall));
      first = index + 1;
    }
    return fences.filter(
      (line) =>
        line.length > 1 &&
        distance(line[0] as Vec2, line.at(-1) as Vec2) >= FENCE.leastM &&
        !inYard(line) &&
        !againstHouse(line),
    );
  });
  return [...sides, ...site.yards.map(({ shut }) => [...shut])];
}

export function isInside(line: Line, walled: Ring): boolean {
  return line.every((point) => pointInRing(point, walled));
}
