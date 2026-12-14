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

export function shortestPath(network: Network, from: number, to: number): Step[] {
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

export function wander(network: Network, start: number, random: Random, target: number): Step[] {
  const steps: Step[] = [];
  let node = start;
  let previous = -1;
  let walked = 0;
  while (walked < target) {
    const choices = (network.around[node] as number[]).filter((link) => link !== previous);
    const linkIndex = pick(random, choices.length > 0 ? choices : (network.around[node] as number[]));
    const link = network.links[linkIndex] as Link;
    steps.push({ link: linkIndex, forward: link.from === node });
    walked += link.length;
    node = otherEnd(link, node);
    previous = linkIndex;
  }
  return [...steps, ...shortestPath(network, node, start)];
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

export function farthestFromStart(path: Path): readonly [number, number] {
  const [sx, , sz] = path.points[0] as Vec3;
  let best = path.points[0] as Vec3;
  let bestDistance = 0;
  for (const point of path.points) {
    const away = Math.hypot(point[0] - sx, point[2] - sz);
    if (away > bestDistance) {
      best = point;
      bestDistance = away;
    }
  }
  return [best[0], best[2]];
}
