import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2, Vector3 } from "three";
import {
  densify,
  signedArea,
  withOrientation,
  type Line,
  type Ring,
  type Vec2,
} from "../../domain/geo/polygon.ts";
import { ribbon } from "../../domain/terrain/drape.ts";
import type { Heightmap } from "../../domain/terrain/heightmap.ts";

export type HeightAt = (x: number, z: number) => number;

export type Prism = {
  readonly outer: Ring;
  readonly holes: readonly Ring[];
  readonly bottom: HeightAt;
  readonly top: HeightAt;
};

class TriangleSoup {
  readonly positions: number[] = [];
  private readonly edgeA = new Vector3();
  private readonly edgeB = new Vector3();

  add(a: Vector3, b: Vector3, c: Vector3, facing: Vector3) {
    const normal = this.edgeA.subVectors(b, a).cross(this.edgeB.subVectors(c, a));
    const [second, third] = normal.dot(facing) >= 0 ? [b, c] : [c, b];
    this.positions.push(a.x, a.y, a.z, second.x, second.y, second.z, third.x, third.y, third.z);
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

const UP = new Vector3(0, 1, 0);

function addWalls(soup: TriangleSoup, ring: Ring, prism: Prism, courtyard: boolean) {
  const positive = signedArea(ring) >= 0 !== courtyard;
  for (let index = 0; index < ring.length; index += 1) {
    const [ax, az] = ring[index] as Vec2;
    const [bx, bz] = ring[(index + 1) % ring.length] as Vec2;
    const outward = positive ? new Vector3(bz - az, 0, -(bx - ax)) : new Vector3(-(bz - az), 0, bx - ax);
    const bottomA = new Vector3(ax, prism.bottom(ax, az), az);
    const bottomB = new Vector3(bx, prism.bottom(bx, bz), bz);
    const topA = new Vector3(ax, prism.top(ax, az), az);
    const topB = new Vector3(bx, prism.top(bx, bz), bz);
    soup.add(bottomA, bottomB, topB, outward);
    soup.add(bottomA, topB, topA, outward);
  }
}

function triangulate(outer: Ring, holes: readonly Ring[]): { points: Vec2[]; faces: number[][] } {
  const contour = withOrientation(outer, true).map(([x, z]) => new Vector2(x, z));
  const holeVectors = holes.map((hole) => withOrientation(hole, false).map(([x, z]) => new Vector2(x, z)));
  const faces = ShapeUtils.triangulateShape(contour, holeVectors);
  const points = [...contour, ...holeVectors.flat()].map((vector): Vec2 => [vector.x, vector.y]);
  return { points, faces };
}

export type Triangle = readonly [Vec2, Vec2, Vec2];

export function trianglesOf(outer: Ring, holes: readonly Ring[] = []): Triangle[] {
  const { points, faces } = triangulate(outer, holes);
  return faces.map(([a, b, c]) => [
    points[a as number] as Vec2,
    points[b as number] as Vec2,
    points[c as number] as Vec2,
  ]);
}

export function prismGeometry(prisms: readonly Prism[]): BufferGeometry {
  const soup = new TriangleSoup();
  for (const prism of prisms) {
    addWalls(soup, prism.outer, prism, false);
    for (const hole of prism.holes) addWalls(soup, hole, prism, true);
    for (const [a, b, c] of trianglesOf(prism.outer, prism.holes)) {
      soup.add(
        new Vector3(a[0], prism.top(a[0], a[1]), a[1]),
        new Vector3(b[0], prism.top(b[0], b[1]), b[1]),
        new Vector3(c[0], prism.top(c[0], c[1]), c[1]),
        UP,
      );
    }
  }
  return soup.geometry();
}

export function ribbonGeometry(
  lines: readonly { line: Line; width: number; heightAt: HeightAt }[],
  maxSegment: number,
  lift: number,
): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { line, width, heightAt } of lines) {
    const strip = ribbon(densify(line, maxSegment), width, heightAt, lift);
    const offset = positions.length / 3;
    positions.push(...strip.positions);
    for (const index of strip.indices) indices.push(index + offset);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export type TerrainBlock = {
  readonly map: Heightmap;
  readonly rect: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly bottom: number;
};

export function terrainGeometry({ map, rect, bottom }: TerrainBlock): BufferGeometry {
  const { columns, rows } = map;
  const stepX = (map.maxX - map.minX) / (columns - 1);
  const stepZ = (map.maxZ - map.minZ) / (rows - 1);
  const xAt = (column: number) =>
    column === 0 ? rect.minX : column === columns - 1 ? rect.maxX : map.minX + column * stepX;
  const zAt = (row: number) =>
    row === 0 ? rect.minZ : row === rows - 1 ? rect.maxZ : map.minZ + row * stepZ;
  const heightAt = (column: number, row: number) => map.values[row * columns + column] as number;

  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1)
      positions.push(xAt(column), heightAt(column, row), zAt(row));
  }
  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const a = row * columns + column;
      const b = a + 1;
      const c = a + columns;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const topCount = indices.length;

  const edge = (cells: { column: number; row: number }[], outward: Vector3) => {
    for (let index = 0; index < cells.length - 1; index += 1) {
      const from = cells[index] as { column: number; row: number };
      const to = cells[index + 1] as { column: number; row: number };
      const base = positions.length / 3;
      const fromTop = new Vector3(xAt(from.column), heightAt(from.column, from.row), zAt(from.row));
      const toTop = new Vector3(xAt(to.column), heightAt(to.column, to.row), zAt(to.row));
      positions.push(fromTop.x, fromTop.y, fromTop.z, toTop.x, toTop.y, toTop.z);
      positions.push(fromTop.x, bottom, fromTop.z, toTop.x, bottom, toTop.z);
      const normal = new Vector3().subVectors(toTop, fromTop).cross(new Vector3(0, bottom - fromTop.y, 0));
      const forward = normal.dot(outward) >= 0;
      if (forward) indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      else indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  };
  const range = (length: number) => Array.from({ length }, (_, index) => index);
  edge(
    range(columns).map((column) => ({ column, row: 0 })),
    new Vector3(0, 0, -1),
  );
  edge(
    range(columns).map((column) => ({ column, row: rows - 1 })),
    new Vector3(0, 0, 1),
  );
  edge(
    range(rows).map((row) => ({ column: 0, row })),
    new Vector3(-1, 0, 0),
  );
  edge(
    range(rows).map((row) => ({ column: columns - 1, row })),
    new Vector3(1, 0, 0),
  );

  const floor = positions.length / 3;
  positions.push(rect.minX, bottom, rect.minZ, rect.maxX, bottom, rect.minZ);
  positions.push(rect.minX, bottom, rect.maxZ, rect.maxX, bottom, rect.maxZ);
  indices.push(floor, floor + 1, floor + 2, floor + 1, floor + 3, floor + 2);

  const uvs: number[] = [];
  for (let index = 0; index < positions.length; index += 3) {
    uvs.push(
      ((positions[index] as number) - rect.minX) / (rect.maxX - rect.minX),
      1 - ((positions[index + 2] as number) - rect.minZ) / (rect.maxZ - rect.minZ),
    );
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  geometry.addGroup(0, topCount, 0);
  geometry.addGroup(topCount, indices.length - topCount, 1);
  geometry.computeVertexNormals();
  return geometry;
}
