import { splitAtJunctions, pointKey } from "../city/graph.ts";
import type { StreetKind } from "../city/classify.ts";
import { densify, distance, type Line, type Vec2 } from "../geo/polygon.ts";

export type Vec3 = readonly [x: number, y: number, z: number];

export type Walkway = {
  readonly id: number;
  readonly kind: StreetKind;
  readonly line: Line;
  readonly height?: ((along: number) => number) | undefined;
};

export type Link = {
  readonly from: number;
  readonly to: number;
  readonly points: readonly Vec3[];
  readonly length: number;
  readonly street: number;
};

export type Network = {
  readonly nodes: readonly Vec2[];
  readonly links: readonly Link[];
  readonly around: readonly (readonly number[])[];
};

export const NETWORK_STEP_M = 4;

function lift(
  way: Walkway,
  piece: readonly Vec2[],
  start: number,
  ground: (x: number, z: number) => number,
): Vec3[] {
  const points = densify(piece, NETWORK_STEP_M);
  let along = start;
  return points.map((point, index) => {
    if (index > 0) along += distance(points[index - 1] as Vec2, point);
    const height = way.height === undefined ? ground(...point) : way.height(along);
    return [point[0], height, point[1]];
  });
}

function measure(points: readonly Vec3[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [x0, , z0] = points[index - 1] as Vec3;
    const [x1, , z1] = points[index] as Vec3;
    total += Math.hypot(x1 - x0, z1 - z0);
  }
  return total;
}

function connected(nodeCount: number, links: readonly Link[], minPartM: number | undefined): Set<number> {
  const parent = Array.from({ length: nodeCount }, (_, index) => index);
  const root = (node: number): number => {
    let current = node;
    while (parent[current] !== current) current = parent[current] as number;
    return current;
  };
  for (const { from, to } of links) parent[root(from)] = root(to);
  if (minPartM !== undefined) {
    const lengths = new Map<number, number>();
    for (const { from, length } of links) lengths.set(root(from), (lengths.get(root(from)) ?? 0) + length);
    return new Set(
      Array.from({ length: nodeCount }, (_, node) => node).filter(
        (node) => (lengths.get(root(node)) ?? 0) >= minPartM,
      ),
    );
  }
  const sizes = new Map<number, number>();
  for (let node = 0; node < nodeCount; node += 1) sizes.set(root(node), (sizes.get(root(node)) ?? 0) + 1);
  let best = -1;
  let bestSize = 0;
  for (const [candidate, size] of sizes) {
    if (size > bestSize) {
      best = candidate;
      bestSize = size;
    }
  }
  return new Set(Array.from({ length: nodeCount }, (_, node) => node).filter((node) => root(node) === best));
}

export function buildNetwork(
  ways: readonly Walkway[],
  ground: (x: number, z: number) => number,
  minPartM?: number,
): Network {
  const allNodes: Vec2[] = [];
  const index = new Map<string, number>();
  const nodeFor = (point: Vec2) => {
    const key = pointKey(point);
    const existing = index.get(key);
    if (existing !== undefined) return existing;
    allNodes.push(point);
    index.set(key, allNodes.length - 1);
    return allNodes.length - 1;
  };

  const allLinks: Link[] = [];
  splitAtJunctions(ways.map((way) => way.line)).forEach((pieces, wayIndex) => {
    const way = ways[wayIndex] as Walkway;
    let start = 0;
    for (const piece of pieces) {
      const points = lift(way, piece, start, ground);
      const length = measure(points);
      start += length;
      const from = nodeFor(piece[0] as Vec2);
      const to = nodeFor(piece.at(-1) as Vec2);
      if (from !== to && length > 0) allLinks.push({ from, to, points, length, street: way.id });
    }
  });

  const keep = connected(allNodes.length, allLinks, minPartM);
  const remap = new Map([...keep].sort((a, b) => a - b).map((node, position) => [node, position]));
  const nodes = [...remap.keys()].map((node) => allNodes[node] as Vec2);
  const links = allLinks
    .filter((link) => keep.has(link.from))
    .map((link) => ({ ...link, from: remap.get(link.from) as number, to: remap.get(link.to) as number }));
  const around = nodes.map((): number[] => []);
  links.forEach((link, position) => {
    around[link.from]?.push(position);
    around[link.to]?.push(position);
  });
  return { nodes, links, around };
}
