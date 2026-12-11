import { clipBelow, evaluate, type Linear } from "../geo/clip.ts";
import { orientedBox, type Ring, type Vec2 } from "../geo/polygon.ts";
import type { RoofShape } from "./classify.ts";

export const ROOF_PITCH_DEG = 25;
export const ROOF_MAX_RISE_M = 3.5;

export type Plane = Linear;

export type RoofFace = { readonly plane: Plane; readonly polygon: Vec2[] };

export function roofHeight(planes: readonly Plane[], point: Vec2): number {
  return Math.min(...planes.map((plane) => evaluate(plane, point)));
}

export function roofPlanes(
  footprint: Ring,
  shape: RoofShape,
  eave: number,
  pitchDeg = ROOF_PITCH_DEG,
  maxRise = ROOF_MAX_RISE_M,
): Plane[] {
  const box = orientedBox(footprint);
  const halfWidth = box.width / 2;
  if (shape === "flat" || halfWidth === 0) return [{ a: 0, b: 0, c: eave }];
  const halfLength = box.length / 2;
  const slope = Math.min(Math.tan((pitchDeg * Math.PI) / 180), maxRise / halfWidth);
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);
  const [centerX, centerZ] = box.center;
  const plane = (alongLength: number, across: number, rise: number): Plane => {
    const a = alongLength * cos - across * sin;
    const b = alongLength * sin + across * cos;
    return { a, b, c: eave + rise - a * centerX - b * centerZ };
  };
  const sides = [plane(0, -slope, slope * halfWidth), plane(0, slope, slope * halfWidth)];
  const end = (sign: number) => plane(-sign * slope, 0, slope * halfLength);
  if (shape === "gabled") return sides;
  if (shape === "side-hipped") return [...sides, end(1)];
  return [...sides, end(1), end(-1)];
}

export function roofCrossings(start: Vec2, end: Vec2, planes: readonly Plane[]): number[] {
  const crossings = new Set<number>();
  for (let first = 0; first < planes.length; first += 1) {
    for (let second = first + 1; second < planes.length; second += 1) {
      const difference = (point: Vec2) =>
        evaluate(planes[first] as Plane, point) - evaluate(planes[second] as Plane, point);
      const atStart = difference(start);
      const atEnd = difference(end);
      if (atStart === atEnd) continue;
      const t = atStart / (atStart - atEnd);
      if (t > 1e-6 && t < 1 - 1e-6) crossings.add(t);
    }
  }
  return [...crossings].sort((left, right) => left - right);
}

export function roofFaces(polygon: readonly Vec2[], planes: readonly Plane[]): RoofFace[] {
  const faces: RoofFace[] = [];
  for (const plane of planes) {
    let piece: Vec2[] = [...polygon];
    for (const other of planes) {
      if (other === plane || piece.length < 3) continue;
      piece = clipBelow(piece, { a: plane.a - other.a, b: plane.b - other.b, c: plane.c - other.c });
    }
    if (piece.length >= 3) faces.push({ plane, polygon: piece });
  }
  return faces;
}
