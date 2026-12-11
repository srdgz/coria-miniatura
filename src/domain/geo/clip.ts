import type { Bounds, Line, Ring, Vec2 } from "./polygon.ts";

export function clipLine(line: Line, box: Bounds): Vec2[][] {
  const pieces: Vec2[][] = [];
  let current: Vec2[] = [];

  for (let index = 1; index < line.length; index += 1) {
    const segment = clipSegment(line[index - 1] as Vec2, line[index] as Vec2, box);
    if (segment === null) {
      if (current.length > 1) pieces.push(current);
      current = [];
      continue;
    }
    const [start, end] = segment;
    const last = current.at(-1);
    if (last === undefined || last[0] !== start[0] || last[1] !== start[1]) {
      if (current.length > 1) pieces.push(current);
      current = [start];
    }
    current.push(end);
  }
  if (current.length > 1) pieces.push(current);
  return pieces;
}

function clipSegment(a: Vec2, b: Vec2, box: Bounds): [Vec2, Vec2] | null {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, a[0] - box.minX],
    [dx, box.maxX - a[0]],
    [-dz, a[1] - box.minZ],
    [dz, box.maxZ - a[1]],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    if (t0 > t1) return null;
  }
  const at = (t: number): Vec2 => (t === 0 ? a : t === 1 ? b : [a[0] + t * dx, a[1] + t * dz]);
  return [at(t0), at(t1)];
}

type Edge = { inside: (point: Vec2) => boolean; cross: (a: Vec2, b: Vec2) => Vec2 };

function edges(box: Bounds): Edge[] {
  const atX =
    (x: number) =>
    (a: Vec2, b: Vec2): Vec2 => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  const atZ =
    (z: number) =>
    (a: Vec2, b: Vec2): Vec2 => [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), z];
  return [
    { inside: (point) => point[0] >= box.minX, cross: atX(box.minX) },
    { inside: (point) => point[0] <= box.maxX, cross: atX(box.maxX) },
    { inside: (point) => point[1] >= box.minZ, cross: atZ(box.minZ) },
    { inside: (point) => point[1] <= box.maxZ, cross: atZ(box.maxZ) },
  ];
}

export function clipRing(ring: Ring, box: Bounds): Vec2[] {
  let output: Vec2[] = [...ring];
  for (const edge of edges(box)) {
    const input = output;
    output = [];
    for (let index = 0; index < input.length; index += 1) {
      const current = input[index] as Vec2;
      const previous = input[(index + input.length - 1) % input.length] as Vec2;
      if (edge.inside(current)) {
        if (!edge.inside(previous)) output.push(edge.cross(previous, current));
        output.push(current);
      } else if (edge.inside(previous)) {
        output.push(edge.cross(previous, current));
      }
    }
  }
  return output;
}

export type Linear = { readonly a: number; readonly b: number; readonly c: number };

export function evaluate(linear: Linear, [x, z]: Vec2): number {
  return linear.a * x + linear.b * z + linear.c;
}

export function clipBelow(polygon: readonly Vec2[], linear: Linear): Vec2[] {
  const result: Vec2[] = [];
  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index] as Vec2;
    const next = polygon[(index + 1) % polygon.length] as Vec2;
    const valueCurrent = evaluate(linear, current);
    const valueNext = evaluate(linear, next);
    if (valueCurrent <= 0) result.push(current);
    if ((valueCurrent < 0 && valueNext > 0) || (valueCurrent > 0 && valueNext < 0)) {
      const t = valueCurrent / (valueCurrent - valueNext);
      result.push([current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t]);
    }
  }
  return result;
}
