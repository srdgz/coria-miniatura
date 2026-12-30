import type { Street } from "../city/schema.ts";
import { densify, distance, type Vec2 } from "../geo/polygon.ts";
import { between, seeded } from "../random.ts";
import type { Facades } from "../life/facades.ts";
import { NETWORK_STEP_M, buildNetwork, type Network, type Vec3 } from "../life/network.ts";
import { measurePath, pathOf, sampleAt, shortestPath, wander, type Path, type Pose } from "../life/route.ts";
import { walkways } from "../life/ways.ts";
import { FIESTA } from "./calendar.ts";

export type RoutePlan = { readonly streets: readonly number[]; readonly toril: Vec2 };

export const ENCIERRO = {
  streets: [438438336, 253684967, 84662168, 84887709] as readonly number[],
  toril: [1, -44] as Vec2,
  approach: [
    [-38.65, -8.05],
    [-7.85, -36.3],
  ] as readonly [Vec2, Vec2],
  officialM: 555,
  cabestros: [
    { back: -2.5, side: 1.1 },
    { back: 3, side: -1.3 },
    { back: 5.5, side: 1.2 },
    { back: 8, side: -0.6 },
  ],
  runners: { count: 26, seed: 2406, lead: [3, 34], sway: [1, 4], side: 1.6, wall: 2.3, caught: 2.5 },
  loose: { seed: 1873, loopM: 2400, pace: 2.4, surge: 6, surgeS: 9 },
  refuge: { near: 14, far: 26 },
  squeezeM: 0.05,
  room: { steer: 0.75, runner: 0.35 },
  detour: { ratio: 1.6, slackM: 20 },
} as const;

export const RUN_SPEED = ENCIERRO.officialM / FIESTA.runS;

export type Herd = { readonly bull: Pose; readonly cabestros: readonly Pose[] };

function ends(lines: readonly (readonly Vec2[])[]): [Vec2, Vec2] {
  const tips = lines.flatMap((line) => [line[0] as Vec2, line.at(-1) as Vec2]);
  let best: [Vec2, Vec2] = [tips[0] as Vec2, tips[1] as Vec2];
  for (const a of tips) for (const b of tips) if (distance(a, b) > distance(...best)) best = [a, b];
  return best;
}

export function nearestNode(network: Network, point: Vec2): number {
  let best = 0;
  network.nodes.forEach((node, index) => {
    if (distance(node, point) < distance(network.nodes[best] as Vec2, point)) best = index;
  });
  return best;
}

export function routeWaypoints(streets: readonly Street[], plan: RoutePlan): Vec2[] {
  const pairs = plan.streets.map((id) => {
    const lines = streets.filter((street) => street.id === id).map(({ line }) => line);
    if (lines.length === 0) throw new Error(`The encierro's street ${String(id)} is missing`);
    return ends(lines);
  });
  const waypoints: Vec2[] = [];
  pairs.forEach(([a, b], index) => {
    const previous = waypoints.at(-1);
    const next = pairs[index + 1];
    const reference = previous ?? (next === undefined ? plan.toril : next[0]);
    const startsAtA =
      previous === undefined
        ? distance(a, reference) > distance(b, reference)
        : distance(a, reference) <= distance(b, reference);
    waypoints.push(...(startsAtA ? [a, b] : [b, a]));
  });
  return [...waypoints, plan.toril];
}

type Ground = (x: number, z: number) => number;

function straight(from: Vec2, to: Vec2, ground: Ground): Vec3[] {
  return densify([from, to], NETWORK_STEP_M).map(([x, z]) => [x, ground(x, z), z]);
}

function walked(network: Network, from: number, to: number): Path | null {
  try {
    return pathOf(network, shortestPath(network, from, to));
  } catch {
    return null;
  }
}

export function encierroRoute(
  network: Network,
  waypoints: readonly Vec2[],
  ground: Ground,
  approach: readonly Vec2[] = [],
): Path {
  const { ratio, slackM } = ENCIERRO.detour;
  const nodes = (approach.length === 0 ? waypoints : waypoints.slice(0, -1)).map((point) =>
    nearestNode(network, point),
  );
  const points: Vec3[] = [];
  const streets: number[] = [];
  const add = (more: readonly Vec3[], ids: readonly number[]) => {
    points.push(...(points.length === 0 ? more : more.slice(1)));
    for (const id of ids) if (streets.at(-1) !== id) streets.push(id);
  };
  for (let index = 1; index < nodes.length; index += 1) {
    const from = nodes[index - 1] as number;
    const to = nodes[index] as number;
    if (from === to) continue;
    const a = network.nodes[from] as Vec2;
    const b = network.nodes[to] as Vec2;
    const path = walked(network, from, to);
    if (path !== null && path.length <= ratio * distance(a, b) + slackM) add(path.points, path.streets);
    else add(straight(a, b, ground), []);
  }
  const [joint] = approach;
  if (joint !== undefined) {
    const away = ([x, , z]: Vec3) => distance([x, z], joint);
    let cut = 0;
    points.forEach((point, index) => {
      if (away(point) < away(points[cut] as Vec3)) cut = index;
    });
    points.splice(cut + 1);
  }
  const [lastX, , lastZ] = points.at(-1) as Vec3;
  let from: Vec2 = [lastX, lastZ];
  for (const point of [...approach, waypoints.at(-1) as Vec2]) {
    if (distance(from, point) > 0) add(straight(from, point, ground), []);
    from = point;
  }
  return measurePath(points, streets);
}

export function runRoute(streets: readonly Street[], ground: Ground): Path {
  const network = buildNetwork(walkways(streets, ground), ground);
  return encierroRoute(network, routeWaypoints(streets, ENCIERRO), ground, ENCIERRO.approach);
}

export function openStreets(streets: readonly Street[], route: Path): Street[] {
  const closed = new Set(route.streets);
  return streets.filter(({ id }) => !closed.has(id));
}

export function beside({ position: [x, y, z], heading }: Pose, back: number, side: number): Pose {
  return {
    position: [
      x - Math.sin(heading) * back + Math.cos(heading) * side,
      y,
      z - Math.cos(heading) * back - Math.sin(heading) * side,
    ],
    heading,
  };
}

export function bullAlong(route: Path, elapsed: number): number {
  return route.length - RUN_SPEED * (FIESTA.runS - elapsed);
}

const END_M = 1e-6;

function upTo(route: Path, along: number): Pose {
  return sampleAt(route, Math.min(along, route.length - END_M));
}

function onRoute(route: Path, along: number): Pose | null {
  return along >= 0 && along <= route.length ? upTo(route, along) : null;
}

export type SideAt = (pose: Pose, side: number) => number;

const freely: SideAt = (_, side) => side;

export function squeezed(facades: Facades, margin: number): SideAt {
  return (pose, side) => {
    for (let reach = Math.abs(side); reach > 0; reach -= ENCIERRO.squeezeM) {
      const { position } = beside(pose, 0, Math.sign(side) * reach);
      if (facades.clear([position[0], position[2]], margin)) return Math.sign(side) * reach;
    }
    return 0;
  };
}

export function herdAt(route: Path, elapsed: number, sideAt = freely): Herd | null {
  const along = bullAlong(route, elapsed);
  const bull = onRoute(route, along);
  if (bull === null) return null;
  const cabestros = ENCIERRO.cabestros.flatMap(({ back, side }) => {
    const pose = onRoute(route, Math.min(route.length, along - back));
    return pose === null ? [] : [beside(pose, 0, sideAt(pose, side))];
  });
  return { bull, cabestros };
}

export type Runner = {
  readonly lead: number;
  readonly sway: number;
  readonly rate: number;
  readonly phase: number;
  readonly side: number;
  readonly seed: number;
};

export function runners(plan = ENCIERRO.runners): Runner[] {
  const random = seeded(plan.seed);
  return Array.from({ length: plan.count }, () => ({
    lead: between(random, ...plan.lead),
    sway: between(random, ...plan.sway),
    rate: between(random, 0.15, 0.45),
    phase: between(random, 0, Math.PI * 2),
    side: between(random, -plan.side, plan.side),
    seed: Math.floor(random() * 1_000_000),
  }));
}

export function runnerAt(route: Path, runner: Runner, elapsed: number, sideAt = freely): Pose | null {
  const { wall, caught } = ENCIERRO.runners;
  const lead = runner.lead + runner.sway * Math.sin(runner.rate * elapsed + runner.phase);
  const along = bullAlong(route, elapsed) + lead;
  if (along < 0) return null;
  const side = lead < caught ? Math.sign(runner.side || 1) * wall : runner.side;
  if (along <= route.length) {
    const pose = upTo(route, along);
    return beside(pose, 0, sideAt(pose, side));
  }
  const spread = Math.min(along - route.length, 12);
  return beside(sampleAt(route, route.length - 2 - spread), 0, side * (1 + spread / 4));
}

export function looseRoute(network: Network, plan = ENCIERRO): Path {
  const start = nearestNode(network, plan.toril);
  return pathOf(network, wander(network, start, seeded(plan.loose.seed), plan.loose.loopM));
}

export function looseAlong(elapsed: number, plan = ENCIERRO.loose): number {
  return plan.pace * elapsed + plan.surge * Math.sin(elapsed / plan.surgeS);
}

export function looseBullAt(route: Path, elapsed: number): Pose {
  return sampleAt(route, looseAlong(elapsed));
}

export function refuge(fromBull: number, plan = ENCIERRO.refuge): number {
  if (fromBull <= plan.near) return 1;
  if (fromBull >= plan.far) return 0;
  return (plan.far - fromBull) / (plan.far - plan.near);
}

export function groundGap([ax, , az]: Vec3, [bx, , bz]: Vec3): number {
  return Math.hypot(bx - ax, bz - az);
}
