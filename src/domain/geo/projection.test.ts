import { describe, expect, it } from "vitest";
import { bboxCenter, createProjection, projectBbox } from "./projection.ts";

const origin = { lat: 39.983, lon: -6.5364 };
const projection = createProjection(origin);

describe("createProjection", () => {
  it("places the origin at zero", () => {
    expect(projection.toLocal(origin)).toEqual({ x: 0, z: -0 });
  });

  it("puts the east on positive x and the north on negative z", () => {
    const point = projection.toLocal({ lat: origin.lat + 0.001, lon: origin.lon + 0.001 });
    expect(point.x).toBeGreaterThan(0);
    expect(point.z).toBeLessThan(0);
  });

  it("measures one thousandth of a degree as about 111 m north and 85 m east at Coria", () => {
    const point = projection.toLocal({ lat: origin.lat + 0.001, lon: origin.lon + 0.001 });
    expect(point.z).toBeCloseTo(-111.19, 1);
    expect(point.x).toBeCloseTo(85.2, 1);
  });

  it("returns to the same coordinate", () => {
    const corner = { lat: 39.9814, lon: -6.5386 };
    const back = projection.toGeo(projection.toLocal(corner));
    expect(back.lat).toBeCloseTo(corner.lat, 10);
    expect(back.lon).toBeCloseTo(corner.lon, 10);
  });
});

describe("bboxCenter", () => {
  it("is the midpoint of the box", () => {
    expect(bboxCenter({ south: 10, west: -4, north: 12, east: -2 })).toEqual({ lat: 11, lon: -3 });
  });
});

describe("projectBbox", () => {
  it("projects a box centred on the origin symmetrically", () => {
    const rect = projectBbox({ south: 39.982, west: -6.5374, north: 39.984, east: -6.5354 }, projection);
    expect(rect.minX).toBeCloseTo(-rect.maxX, 6);
    expect(rect.minZ).toBeCloseTo(-rect.maxZ, 6);
    expect(rect.minX).toBeLessThan(rect.maxX);
    expect(rect.minZ).toBeLessThan(rect.maxZ);
  });
});
