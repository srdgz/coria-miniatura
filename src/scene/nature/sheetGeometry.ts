import { BufferAttribute, BufferGeometry } from "three";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { trianglesOf } from "../geometry/builders.ts";

export function sheetGeometry(
  outline: readonly Vec2[],
  level: number,
  offset: readonly [number, number] = [0, 0],
) {
  const positions: number[] = [];
  for (const triangle of trianglesOf(outline)) {
    const [a, b, c] = triangle;
    for (const [x, z] of [a, c, b]) positions.push(x + offset[0], level, z + offset[1]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function edgeGeometry(outline: readonly Vec2[], level: number) {
  const positions = outline.flatMap(([x, z]) => [x, level, z]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  return geometry;
}
