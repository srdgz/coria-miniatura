import { pick, type Random } from "../random.ts";
import type { Link, Network, Vec3 } from "./network.ts";

export type Path = {
  readonly points: readonly Vec3[];
  readonly distances: readonly number[];
  readonly length: number;
  readonly streets: readonly number[];
};

export type Step = { readonly link: number; readonly forward: boolean };

export function otherEnd(link: Link, node: number): number {
  return link.from === node ? link.to : link.from;
}

export function opensFrom(link: Link, node: number): boolean {
  return link.oneway === undefined || link.from === node;
}

export type Avoid = { readonly leave?: number | undefined; readonly reach?: number | undefined };

export function shortestPath(network: Network, from: number, to: number, avoid: Avoid = {}): Step[] {
  const best = network.nodes.map(() => Infinity);
  const via: (Step | undefined)[] = network.nodes.map(() => undefined);
  const done = new Set<number>();
  best[from] = 0;
  while (done.size < network.nodes.length) {
    let node = -1;
    for (let candidate = 0; candidate < best.length; candidate += 1) {
      if (!done.has(candidate) && (node < 0 || (best[candidate] as number) < (best[node] as number)))
        node = candidate;
    }
    if (node === to || best[node] === Infinity) break;
    done.add(node);
    for (const linkIndex of network.around[node] as number[]) {
      const link = network.links[linkIndex] as Link;
      const next = otherEnd(link, node);
      if (!opensFrom(link, node)) continue;
      if ((node === from && linkIndex === avoid.leave) || (next === to && linkIndex === avoid.reach))
        continue;
      const cost = (best[node] as number) + link.length;
      if (cost < (best[next] as number)) {
        best[next] = cost;
        via[next] = { link: linkIndex, forward: link.from === node };
      }
    }
  }
  if (best[to] === Infinity) throw new Error(`No way from node ${String(from)} to node ${String(to)}`);
  const steps: Step[] = [];
  for (let node = to; node !== from;) {
    const step = via[node] as Step;
    steps.unshift(step);
    const link = network.links[step.link] as Link;
    node = step.forward ? link.from : link.to;
  }
  return steps;
}

export const WANDER_DETOURS = 40;

function homeFrom(network: Network, node: number, start: number, steps: readonly Step[]): Step[] | undefined {
  const leave = (steps.at(-1) as Step).link;
  const reach = (steps[0] as Step).link;
  if (node === start) return leave === reach ? undefined : [];
  try {
    return shortestPath(network, node, start, { leave, reach });
  } catch {
    return undefined;
  }
}

export function wander(
  network: Network,
  start: number,
  random: Random,
  target: number,
  first?: number,
): Step[] {
  const steps: Step[] = [];
  let node = start;
  let previous = -1;
  let walked = 0;
  for (let detours = 0; ;) {
    if (walked >= target) {
      const home = homeFrom(network, node, start, steps);
      if (home !== undefined) return [...steps, ...home];
      if (detours >= WANDER_DETOURS) return [...steps, ...shortestPath(network, node, start)];
      detours += 1;
    }
    const open = (network.around[node] as number[]).filter((link) =>
      opensFrom(network.links[link] as Link, node),
    );
    const choices = open.filter((link) => link !== previous);
    const linkIndex =
      steps.length === 0 && first !== undefined ? first : pick(random, choices.length > 0 ? choices : open);
    const link = network.links[linkIndex] as Link;
    steps.push({ link: linkIndex, forward: link.from === node });
    walked += link.length;
    node = otherEnd(link, node);
    previous = linkIndex;
  }
}

export function pathOf(network: Network, steps: readonly Step[]): Path {
  const points: Vec3[] = [];
  const streets: number[] = [];
  for (const { link: linkIndex, forward } of steps) {
    const link = network.links[linkIndex] as Link;
    const oriented = forward ? link.points : [...link.points].reverse();
    points.push(...(points.length === 0 ? oriented : oriented.slice(1)));
    if (streets.at(-1) !== link.street) streets.push(link.street);
  }
  return measurePath(points, streets);
}

export function stepStarts(network: Network, steps: readonly Step[]): number[] {
  const starts: number[] = [];
  let index = 0;
  for (const { link } of steps) {
    starts.push(index);
    index += (network.links[link] as Link).points.length - 1;
  }
  return starts;
}

export function shiftPath(path: Path, starts: readonly number[], sides: readonly number[]): Path {
  const last = path.points.length - 1;
  const [fx, , fz] = path.points[0] as Vec3;
  const [lx, , lz] = path.points[last] as Vec3;
  const closed = last > 1 && fx === lx && fz === lz;
  const before = (index: number) => (index > 0 ? index - 1 : closed ? last - 1 : 0);
  const after = (index: number) => (index < last ? index + 1 : closed ? 1 : last);
  const points = path.points.map((point, index): Vec3 => {
    let step = 0;
    while (step + 1 < starts.length && (starts[step + 1] as number) <= index) step += 1;
    const side = sides[step] as number;
    const [x0, , z0] = path.points[before(index)] as Vec3;
    const [x1, , z1] = path.points[after(index)] as Vec3;
    const length = Math.hypot(x1 - x0, z1 - z0);
    if (side === 0 || length === 0) return point;
    return [point[0] - ((z1 - z0) / length) * side, point[1], point[2] + ((x1 - x0) / length) * side];
  });
  return measurePath(points, path.streets);
}

export function measurePath(points: readonly Vec3[], streets: readonly number[]): Path {
  const distances = [0];
  for (let index = 1; index < points.length; index += 1) {
    const [x0, , z0] = points[index - 1] as Vec3;
    const [x1, , z1] = points[index] as Vec3;
    distances.push((distances[index - 1] as number) + Math.hypot(x1 - x0, z1 - z0));
  }
  return { points, distances, length: distances.at(-1) as number, streets };
}

export type Pose = { readonly position: Vec3; readonly heading: number };

export function sampleAt(path: Path, travelled: number): Pose {
  const at = ((travelled % path.length) + path.length) % path.length;
  let low = 0;
  let high = path.distances.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((path.distances[middle] as number) <= at) low = middle;
    else high = middle;
  }
  const [x0, y0, z0] = path.points[low] as Vec3;
  const [x1, y1, z1] = path.points[high] as Vec3;
  const span = (path.distances[high] as number) - (path.distances[low] as number);
  const t = span > 0 ? (at - (path.distances[low] as number)) / span : 0;
  return {
    position: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t],
    heading: Math.atan2(x1 - x0, z1 - z0),
  };
}
