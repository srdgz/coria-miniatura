import { BufferAttribute, Vector3, type BufferGeometry } from "three";
import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import type { Heightmap } from "../../domain/terrain/heightmap.ts";
import { roofHeight, roofPlanes } from "../../domain/city/roof.ts";
import { FACADE_ATTRIBUTE, prismGeometry, ribbonGeometry, terrainGeometry, trianglesOf } from "./builders.ts";

const square: Vec2[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

function triangles(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  if (!(position instanceof BufferAttribute)) throw new Error("No positions");
  const index = geometry.getIndex();
  const count = index === null ? position.count : index.count;
  const vertex = (i: number) => {
    const at = index === null ? i : index.getX(i);
    return new Vector3(position.getX(at), position.getY(at), position.getZ(at));
  };
  const result: { a: Vector3; b: Vector3; c: Vector3; normal: Vector3; center: Vector3 }[] = [];
  for (let i = 0; i < count; i += 3) {
    const a = vertex(i);
    const b = vertex(i + 1);
    const c = vertex(i + 2);
    const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
    result.push({ a, b, c, normal, center: new Vector3().add(a).add(b).add(c).divideScalar(3) });
  }
  return result;
}

describe("prismGeometry", () => {
  it("closes a footprint with walls and a flat roof that face outwards and up", () => {
    const geometry = prismGeometry([{ outer: square, holes: [], bottom: () => 0, top: () => 10 }]);
    const faces = triangles(geometry);
    expect(faces).toHaveLength(10);
    const middle = new Vector3(5, 5, 5);
    for (const face of faces) {
      if (Math.abs(face.normal.y) > 0.5) {
        expect(face.normal.y).toBeGreaterThan(0);
        expect(face.center.y).toBeCloseTo(10, 6);
      } else {
        const away = new Vector3().subVectors(face.center, middle).setY(0);
        expect(face.normal.dot(away)).toBeGreaterThan(0);
      }
    }
  });

  it("colours the walls and the roof apart when asked", () => {
    const geometry = prismGeometry([{ outer: square, holes: [], bottom: () => 0, top: () => 10 }], {
      wall: "#FF0000",
      roof: "#0000FF",
    });
    const color = geometry.getAttribute("color");
    const normal = geometry.getAttribute("normal");
    expect(color.count).toBe(geometry.getAttribute("position").count);
    for (let index = 0; index < color.count; index += 1) {
      const roof = normal.getY(index) > 0.5;
      expect([color.getX(index), color.getZ(index)]).toEqual(roof ? [0, 1] : [1, 0]);
    }
  });

  it("raises the walls under a gabled roof to the ridge and slopes the roof on both sides", () => {
    const long: Vec2[] = [
      [0, 0],
      [20, 0],
      [20, 6],
      [0, 6],
    ];
    const roof = roofPlanes(long, "gabled", 10);
    const geometry = prismGeometry([{ outer: long, holes: [], bottom: () => 0, top: () => 10, roof }]);
    const faces = triangles(geometry);
    const ridge = roofHeight(roof, [0, 3]);
    const highest = Math.max(...faces.flatMap((face) => [face.a.y, face.b.y, face.c.y]));
    expect(highest).toBeCloseTo(ridge, 6);
    const gableEnd = faces.filter((face) => Math.abs(face.normal.x) > 0.9 && face.center.x < 1);
    expect(Math.max(...gableEnd.flatMap((face) => [face.a.y, face.b.y, face.c.y]))).toBeCloseTo(ridge, 6);
    const slopes = faces.filter((face) => face.normal.y > 0.5);
    expect(slopes.every((face) => face.normal.y < 0.99)).toBe(true);
    expect(new Set(slopes.map((face) => Math.sign(face.normal.z))).size).toBe(2);
  });

  it("marks each wall point with its place along the wall, its height and the eaves", () => {
    const geometry = prismGeometry([
      { outer: square, holes: [], bottom: () => 2, top: () => 8, facade: { base: 2, eave: 8 } },
    ]);
    const facade = geometry.getAttribute(FACADE_ATTRIBUTE);
    const normal = geometry.getAttribute("normal");
    const values = Array.from({ length: facade.count }, (_, index) => ({
      roof: normal.getY(index) > 0.5,
      along: facade.getX(index),
      up: facade.getY(index),
      length: facade.getZ(index),
      eave: facade.getW(index),
    }));
    for (const value of values.filter((item) => item.roof)) expect(value.length).toBe(0);
    const walls = values.filter((item) => !item.roof);
    expect(new Set(walls.map((item) => item.along))).toEqual(new Set([0, 10]));
    expect(new Set(walls.map((item) => item.up))).toEqual(new Set([0, 6]));
    expect(walls.every((item) => item.length === 10 && item.eave === 6)).toBe(true);
  });

  it("leaves out the colours when none are given", () => {
    const geometry = prismGeometry([{ outer: square, holes: [], bottom: () => 0, top: () => 10 }]);
    expect(geometry.hasAttribute("color")).toBe(false);
    expect(geometry.hasAttribute(FACADE_ATTRIBUTE)).toBe(false);
  });

  it("turns the walls of a courtyard towards the courtyard", () => {
    const hole: Vec2[] = [
      [4, 4],
      [4, 6],
      [6, 6],
      [6, 4],
    ];
    const faces = triangles(prismGeometry([{ outer: square, holes: [hole], bottom: () => 0, top: () => 6 }]));
    const courtyard = faces.filter(
      (face) =>
        Math.abs(face.normal.y) < 0.5 &&
        face.center.x > 3.9 &&
        face.center.x < 6.1 &&
        face.center.z > 3.9 &&
        face.center.z < 6.1,
    );
    expect(courtyard).toHaveLength(8);
    for (const face of courtyard) {
      const towardsMiddle = new Vector3(5 - face.center.x, 0, 5 - face.center.z);
      expect(face.normal.dot(towardsMiddle)).toBeGreaterThan(0);
    }
  });

  it("follows the ground under every corner when asked", () => {
    const faces = triangles(
      prismGeometry([{ outer: square, holes: [], bottom: (x) => x, top: (x) => x + 9 }]),
    );
    const roof = faces.filter((face) => face.normal.y > 0.5);
    for (const face of roof)
      for (const vertex of [face.a, face.b, face.c]) expect(vertex.y).toBeCloseTo(vertex.x + 9, 6);
  });
});

describe("trianglesOf", () => {
  it("covers the area of a footprint whatever its winding", () => {
    const area = (list: ReturnType<typeof trianglesOf>) =>
      list.reduce(
        (sum, [a, b, c]) => sum + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2,
        0,
      );
    expect(area(trianglesOf(square))).toBeCloseTo(100, 6);
    expect(area(trianglesOf([...square].reverse()))).toBeCloseTo(100, 6);
  });
});

describe("ribbonGeometry", () => {
  it("joins several streets into one mesh", () => {
    const geometry = ribbonGeometry(
      [
        {
          line: [
            [0, 0],
            [4, 0],
          ],
          width: 2,
          heightAt: () => 0,
        },
        {
          line: [
            [0, 5],
            [4, 5],
          ],
          width: 2,
          heightAt: () => 3,
        },
      ],
      2,
      0.2,
    );
    const faces = triangles(geometry);
    expect(faces).toHaveLength(8);
    expect(faces.every((face) => face.normal.y > 0)).toBe(true);
    expect(Math.max(...faces.map((face) => face.center.y))).toBeCloseTo(3.2, 5);
  });
});

describe("terrainGeometry", () => {
  const map: Heightmap = {
    columns: 3,
    rows: 3,
    minX: -20,
    maxX: 20,
    minZ: -20,
    maxZ: 20,
    values: [10, 10, 10, 10, 14, 10, 10, 10, 10],
  };
  const disc = { centerX: 0, centerZ: 0, radius: 10 };
  const rect = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
  const geometry = terrainGeometry({ map, disc, rect, bottom: -5, rings: 2, segments: 8 });
  const faces = triangles(geometry);
  const surfaceCount = 8 + 2 * 8;

  it("lays the surface out as a disc that follows the heights of the terrain", () => {
    const position = geometry.getAttribute("position");
    expect([position.getX(0), position.getY(0), position.getZ(0)]).toEqual([0, 14, 0]);
    for (let index = 1; index <= 16; index += 1) {
      const radius = Math.hypot(position.getX(index), position.getZ(index));
      expect([5, 10].some((ring) => Math.abs(ring - radius) < 1e-5)).toBe(true);
    }
  });

  it("maps the ground texture so north is at the top of the image", () => {
    const uv = geometry.getAttribute("uv");
    expect(uv.getX(0)).toBeCloseTo(0.5, 6);
    expect(uv.getY(0)).toBeCloseTo(0.5, 6);
    const north = Array.from({ length: uv.count }, (_, index) => index).find(
      (index) => geometry.getAttribute("position").getZ(index) < -9.99,
    ) as number;
    expect(uv.getY(north)).toBeCloseTo(1, 6);
  });

  it("splits the surface and the round section into two material groups", () => {
    expect(geometry.groups).toHaveLength(2);
    expect(geometry.groups[0]).toMatchObject({ start: 0, count: surfaceCount * 3, materialIndex: 0 });
    expect(geometry.groups[1]?.materialIndex).toBe(1);
  });

  it("faces the surface up, the section out and the floor down", () => {
    const surface = faces.slice(0, surfaceCount);
    expect(surface.every((face) => face.normal.y > 0)).toBe(true);
    const sides = faces.slice(surfaceCount, surfaceCount + 16);
    for (const face of sides)
      expect(face.normal.dot(new Vector3(face.center.x, 0, face.center.z))).toBeGreaterThan(0);
    const floor = faces.slice(surfaceCount + 16);
    expect(floor).toHaveLength(8);
    expect(floor.every((face) => face.normal.y < 0 && face.center.y === -5)).toBe(true);
  });
});
