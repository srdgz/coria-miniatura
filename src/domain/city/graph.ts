import { lineLength, type Line, type Vec2 } from "../geo/polygon.ts";
import type { StreetKind } from "./classify.ts";

export type GraphEdge = readonly [from: number, to: number, length: number, kind: StreetKind];

export type StreetGraph = { readonly nodes: readonly Vec2[]; readonly edges: readonly GraphEdge[] };

export const pointKey = ([x, z]: Vec2): string => `${x.toFixed(2)}:${z.toFixed(2)}`;

export function splitAtJunctions(lines: readonly Line[]): Vec2[][][] {
  const uses = new Map<string, number>();
  for (const line of lines) {
    for (const point of new Set(line.map(pointKey))) uses.set(point, (uses.get(point) ?? 0) + 1);
  }
  return lines.map((line) => {
    const pieces: Vec2[][] = [];
    let current: Vec2[] = [];
    line.forEach((point, index) => {
      current.push(point);
      const junction = (uses.get(pointKey(point)) as number) > 1;
      if (junction && index > 0 && index < line.length - 1) {
        pieces.push(current);
        current = [point];
      }
    });
    if (current.length > 1) pieces.push(current);
    return pieces;
  });
}

export function buildStreetGraph(streets: readonly { kind: StreetKind; line: Line }[]): StreetGraph {
  const nodes: Vec2[] = [];
  const index = new Map<string, number>();
  const edges: GraphEdge[] = [];

  const nodeFor = (point: Vec2) => {
    const key = pointKey(point);
    const existing = index.get(key);
    if (existing !== undefined) return existing;
    nodes.push(point);
    index.set(key, nodes.length - 1);
    return nodes.length - 1;
  };

  for (const { kind, line } of streets) {
    const start = line[0];
    const end = line.at(-1);
    if (start === undefined || end === undefined) continue;
    const from = nodeFor(start);
    const to = nodeFor(end);
    if (from !== to) edges.push([from, to, lineLength(line), kind]);
  }
  return { nodes, edges };
}

export function connectedComponents(graph: StreetGraph): number[][] {
  const neighbours = graph.nodes.map((): number[] => []);
  for (const [from, to] of graph.edges) {
    neighbours[from]?.push(to);
    neighbours[to]?.push(from);
  }
  const visited = new Set<number>();
  const components: number[][] = [];
  for (let start = 0; start < graph.nodes.length; start += 1) {
    if (visited.has(start)) continue;
    const component: number[] = [];
    const stack = [start];
    visited.add(start);
    while (stack.length > 0) {
      const node = stack.pop() as number;
      component.push(node);
      for (const next of neighbours[node] as number[]) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }
    components.push(component);
  }
  return components.sort((a, b) => b.length - a.length);
}

export function largestComponent(graph: StreetGraph): StreetGraph {
  const [biggest = []] = connectedComponents(graph);
  const keep = [...biggest].sort((a, b) => a - b);
  const remap = new Map(keep.map((node, index) => [node, index]));
  return {
    nodes: keep.map((node) => graph.nodes[node] as Vec2),
    edges: graph.edges.flatMap(([from, to, length, kind]): GraphEdge[] => {
      const newFrom = remap.get(from);
      const newTo = remap.get(to);
      return newFrom === undefined || newTo === undefined ? [] : [[newFrom, newTo, length, kind]];
    }),
  };
}
