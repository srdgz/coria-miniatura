import type { Square } from "../city/schema.ts";
import { centroid, densify, distance, insetRing, type Vec2 } from "../geo/polygon.ts";
import { seeded } from "../random.ts";

export type TalanqueraStyle = {
  readonly barsM: number;
  readonly panelM: number;
  readonly rows: number;
  readonly rowRiseM: number;
  readonly rowDepthM: number;
  readonly firstRowM: number;
  readonly insetM: number;
  readonly stepM: number;
  readonly seatGapM: number;
  readonly filled: number;
  readonly seed: number;
};

export const TALANQUERA: TalanqueraStyle = {
  barsM: 2,
  panelM: 0.5,
  rows: 4,
  rowRiseM: 0.42,
  rowDepthM: 0.6,
  firstRowM: 0.45,
  insetM: 2.5,
  stepM: 0.5,
  seatGapM: 0.62,
  filled: 0.6,
  seed: 2306,
};

export type Door = { readonly at: Vec2; readonly widthM: number };

export const PLAZA_DOORS = {
  north: { at: [-29.6, 1.1], widthM: 6 },
  west: { at: [-39.85, -8.4], widthM: 8 },
  south: { at: [-8.5, -38.5], widthM: 7 },
  east: { at: [1.1, -23.15], widthM: 6 },
} as const satisfies Record<string, Door>;

export type TalanqueraPlan =
  | { readonly kind: "around"; readonly square: number; readonly doors: readonly Door[] }
  | {
      readonly kind: "line";
      readonly line: readonly Vec2[];
      readonly arena: Vec2;
      readonly bare?: true;
    };

export const TALANQUERAS: readonly TalanqueraPlan[] = [
  {
    kind: "around",
    square: 84764898,
    doors: Object.values(PLAZA_DOORS),
  },
  {
    kind: "line",
    line: [
      [-26, -134.4],
      [-1, -134.1],
    ],
    arena: [-5, -125],
  },
  {
    kind: "line",
    line: [
      [101.9, -48.6],
      [117.4, -30.1],
    ],
    arena: [113, -48],
  },
  {
    kind: "line",
    line: [
      [-93.2, 70.1],
      [-86.8, 84.1],
    ],
    arena: [-75, 70],
  },
];

export type Run = { readonly line: readonly Vec2[]; readonly arena: Vec2; readonly bare?: true };

export type Seat = {
  readonly at: Vec2;
  readonly lift: number;
  readonly heading: number;
  readonly seed: number;
};

function aroundRuns(ring: readonly Vec2[], doors: readonly Door[], arena: Vec2, stepM: number): Run[] {
  const closed = densify([...ring, ring[0] as Vec2], stepM).slice(0, -1);
  const atDoor = (point: Vec2) => doors.some(({ at, widthM }) => distance(point, at) < widthM / 2);
  const first = closed.findIndex(atDoor);
  if (first < 0) return [{ line: [...closed, closed[0] as Vec2], arena }];
  const turned = [...closed.slice(first), ...closed.slice(0, first)];
  const stands: Vec2[][] = [];
  let current: Vec2[] = [];
  for (const point of [...turned, turned[0] as Vec2]) {
    if (atDoor(point)) {
      if (current.length > 1) stands.push(current);
      current = [];
    } else current.push(point);
  }
  const closings = stands.map((stand, index): Run => ({
    line: [stand.at(-1) as Vec2, (stands[(index + 1) % stands.length] as Vec2[])[0] as Vec2],
    arena,
    bare: true,
  }));
  return [...stands.map((line): Run => ({ line, arena })), ...closings];
}

export function talanqueraRuns(
  squares: readonly Square[],
  plans: readonly TalanqueraPlan[] = TALANQUERAS,
  style = TALANQUERA,
): Run[] {
  return plans.flatMap((plan): Run[] => {
    if (plan.kind === "line")
      return [
        plan.bare === true
          ? { line: plan.line, arena: plan.arena, bare: true }
          : { line: plan.line, arena: plan.arena },
      ];
    const square = squares.find(({ id }) => id === plan.square);
    if (square === undefined) return [];
    return aroundRuns(insetRing(square.ring, style.insetM), plan.doors, centroid(square.ring), style.stepM);
  });
}

export function arenaSide([ax, az]: Vec2, [bx, bz]: Vec2, [px, pz]: Vec2): 1 | -1 {
  return (bx - ax) * (pz - az) - (bz - az) * (px - ax) >= 0 ? 1 : -1;
}

export function towardArena(a: Vec2, b: Vec2, arena: Vec2): Vec2 {
  const length = distance(a, b) || 1;
  const side = arenaSide(a, b, arena);
  return [(-(b[1] - a[1]) / length) * side, ((b[0] - a[0]) / length) * side];
}

export function seatsOf(runs: readonly Run[], style = TALANQUERA): Seat[] {
  const random = seeded(style.seed);
  const seats: Seat[] = [];
  for (const { line, arena } of standing(runs)) {
    for (let index = 1; index < line.length; index += 1) {
      const a = line[index - 1] as Vec2;
      const b = line[index] as Vec2;
      const [nx, nz] = towardArena(a, b, arena);
      const heading = Math.atan2(nx, nz);
      const places = densify([a, b], style.seatGapM).slice(0, -1);
      for (let row = 0; row < style.rows; row += 1) {
        const back = style.firstRowM + row * style.rowDepthM;
        for (const [x, z] of places) {
          if (random() > style.filled) continue;
          seats.push({
            at: [x - nx * back, z - nz * back],
            lift: style.barsM + row * style.rowRiseM,
            heading,
            seed: Math.floor(random() * 1_000_000),
          });
        }
      }
    }
  }
  return seats;
}

export function standing(runs: readonly Run[]): Run[] {
  return runs.filter(({ bare }) => bare !== true);
}

export function crowdSpots(runs: readonly Run[]): Vec2[] {
  return standing(runs).map(({ line }) => {
    const [x, z] = line.reduce<Vec2>(([sx, sz], [px, pz]) => [sx + px, sz + pz], [0, 0]);
    return [x / line.length, z / line.length];
  });
}
