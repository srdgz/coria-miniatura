import { BufferAttribute, BufferGeometry, Color, ShapeUtils, Vector2, Vector3 } from "three";
import { evaluate } from "../../domain/geo/clip.ts";
import { roofCrossings, roofFaces, roofHeight, type Plane } from "../../domain/city/roof.ts";
import {
  densify,
  distance,
  signedArea,
  withOrientation,
  type Line,
  type Ring,
  type Vec2,
} from "../../domain/geo/polygon.ts";
import { ribbon } from "../../domain/terrain/drape.ts";
import type { Heightmap } from "../../domain/terrain/heightmap.ts";

export type HeightAt = (x: number, z: number) => number;

export type Facade = { readonly base: number; readonly eave: number };

export type Prism = {
  readonly outer: Ring;
  readonly holes: readonly Ring[];
  readonly bottom: HeightAt;
  readonly top: HeightAt;
  readonly roof?: readonly Plane[];
  readonly facade?: Facade;
  readonly colors?: PrismColors;
};

export type ExtrudedProfile = {
  readonly outline: Ring;
  readonly holes: readonly Ring[];
  readonly origin: Vec2;
  readonly direction: Vec2;
  readonly depth: number;
  readonly color?: string;
};

export type PrismColors = { readonly wall: string; readonly roof: string };

export const FACADE_ATTRIBUTE = "facade";

type FacadeValues = readonly [number, number, number, number];

type Corner = { readonly position: Vector3; readonly facade?: FacadeValues };

const NO_FACADE: FacadeValues = [0, 0, 0, 0];

class TriangleSoup {
  readonly positions: number[] = [];
  readonly colors: number[] = [];
  readonly facades: number[] = [];
  private withFacades = false;
  private readonly edgeA = new Vector3();
  private readonly edgeB = new Vector3();

  add(a: Corner, b: Corner, c: Corner, facing: Vector3, color?: Color) {
    const normal = this.edgeA
      .subVectors(b.position, a.position)
      .cross(this.edgeB.subVectors(c.position, a.position));
    const corners = normal.dot(facing) >= 0 ? [a, b, c] : [a, c, b];
    for (const corner of corners) {
      this.positions.push(corner.position.x, corner.position.y, corner.position.z);
      if (color !== undefined) this.colors.push(color.r, color.g, color.b);
      if (corner.facade !== undefined) this.withFacades = true;
      this.facades.push(...(corner.facade ?? NO_FACADE));
    }
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    if (this.colors.length > 0)
      geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.colors), 3));
    if (this.withFacades)
      geometry.setAttribute(FACADE_ATTRIBUTE, new BufferAttribute(new Float32Array(this.facades), 4));
    geometry.computeVertexNormals();
    return geometry;
  }
}

const UP = new Vector3(0, 1, 0);

function topAt(prism: Prism, point: Vec2): number {
  return prism.roof === undefined ? prism.top(point[0], point[1]) : roofHeight(prism.roof, point);
}

function addWalls(soup: TriangleSoup, ring: Ring, prism: Prism, courtyard: boolean, color?: Color) {
  const positive = signedArea(ring) >= 0 !== courtyard;
  for (let index = 0; index < ring.length; index += 1) {
    const start = ring[index] as Vec2;
    const end = ring[(index + 1) % ring.length] as Vec2;
    const [ax, az] = start;
    const [bx, bz] = end;
    const outward = positive ? new Vector3(bz - az, 0, -(bx - ax)) : new Vector3(-(bz - az), 0, bx - ax);
    const length = distance(start, end);
    const steps = [0, ...(prism.roof === undefined ? [] : roofCrossings(start, end, prism.roof)), 1];
    const corner = (t: number, top: boolean): Corner => {
      const point: Vec2 = [ax + (bx - ax) * t, az + (bz - az) * t];
      const y = top ? topAt(prism, point) : prism.bottom(point[0], point[1]);
      const position = new Vector3(point[0], y, point[1]);
      const { facade } = prism;
      return facade === undefined
        ? { position }
        : { position, facade: [t * length, y - facade.base, length, facade.eave - facade.base] };
    };
    for (let step = 1; step < steps.length; step += 1) {
      const from = steps[step - 1] as number;
      const to = steps[step] as number;
      const bottomA = corner(from, false);
      const topB = corner(to, true);
      soup.add(bottomA, corner(to, false), topB, outward, color);
      soup.add(bottomA, topB, corner(from, true), outward, color);
    }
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

function profileCorner(profile: ExtrudedProfile, [along, y]: Vec2, across: number): Corner {
  const [dx, dz] = profile.direction;
  return {
    position: new Vector3(
      profile.origin[0] + dx * along - dz * across,
      y,
      profile.origin[1] + dz * along + dx * across,
    ),
  };
}

function addProfileSides(
  soup: TriangleSoup,
  profile: ExtrudedProfile,
  ring: Ring,
  hole: boolean,
  color?: Color,
) {
  const positive = signedArea(ring) >= 0 !== hole;
  const half = profile.depth / 2;
  const [dx, dz] = profile.direction;
  for (let index = 0; index < ring.length; index += 1) {
    const start = ring[index] as Vec2;
    const end = ring[(index + 1) % ring.length] as Vec2;
    const sign = positive ? 1 : -1;
    const normalAlong = sign * (end[1] - start[1]);
    const normalUp = -sign * (end[0] - start[0]);
    const facing = new Vector3(dx * normalAlong, normalUp, dz * normalAlong);
    const a = profileCorner(profile, start, -half);
    const b = profileCorner(profile, end, -half);
    const c = profileCorner(profile, end, half);
    const d = profileCorner(profile, start, half);
    soup.add(a, b, c, facing, color);
    soup.add(a, c, d, facing, color);
  }
}

function addProfile(soup: TriangleSoup, profile: ExtrudedProfile, fallback?: Color) {
  const color = profile.color === undefined ? fallback : new Color(profile.color);
  const half = profile.depth / 2;
  const [dx, dz] = profile.direction;
  const front = new Vector3(-dz, 0, dx);
  const back = front.clone().negate();
  for (const triangle of trianglesOf(profile.outline, profile.holes)) {
    const [a, b, c] = triangle;
    soup.add(
      profileCorner(profile, a, half),
      profileCorner(profile, b, half),
      profileCorner(profile, c, half),
      front,
      color,
    );
    soup.add(
      profileCorner(profile, a, -half),
      profileCorner(profile, b, -half),
      profileCorner(profile, c, -half),
      back,
      color,
    );
  }
  addProfileSides(soup, profile, profile.outline, false, color);
  for (const hole of profile.holes) addProfileSides(soup, profile, hole, true, color);
}

export function prismGeometry(
  prisms: readonly Prism[],
  colors?: PrismColors,
  profiles: readonly ExtrudedProfile[] = [],
): BufferGeometry {
  const soup = new TriangleSoup();
  const fallbackWall = colors === undefined ? undefined : new Color(colors.wall);
  const fallbackRoof = colors === undefined ? undefined : new Color(colors.roof);
  for (const profile of profiles) addProfile(soup, profile, fallbackWall);
  for (const prism of prisms) {
    const wall = prism.colors === undefined ? fallbackWall : new Color(prism.colors.wall);
    const roof = prism.colors === undefined ? fallbackRoof : new Color(prism.colors.roof);
    addWalls(soup, prism.outer, prism, false, wall);
    for (const hole of prism.holes) addWalls(soup, hole, prism, true, wall);
    for (const triangle of trianglesOf(prism.outer, prism.holes)) {
      if (prism.roof === undefined) {
        const [a, b, c] = triangle.map((point) => ({
          position: new Vector3(point[0], prism.top(point[0], point[1]), point[1]),
        }));
        soup.add(a as Corner, b as Corner, c as Corner, UP, roof);
        continue;
      }
      for (const face of roofFaces(triangle, prism.roof)) {
        const corners = face.polygon.map((point) => ({
          position: new Vector3(point[0], evaluate(face.plane, point), point[1]),
        }));
        for (let index = 2; index < corners.length; index += 1) {
          soup.add(corners[0] as Corner, corners[index - 1] as Corner, corners[index] as Corner, UP, roof);
        }
      }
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
