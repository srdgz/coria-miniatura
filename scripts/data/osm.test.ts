import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../src/domain/geo/polygon.ts";
import { isClosed, joinRings, overpassSchema } from "./osm.ts";

describe("joinRings", () => {
  it("keeps closed ways as they are", () => {
    const ring: Vec2[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ];
    expect(joinRings([ring])).toEqual([ring]);
  });

  it("joins open ways end to end, turning them round when needed", () => {
    const rings = joinRings([
      [
        [0, 0],
        [10, 0],
      ],
      [
        [10, 10],
        [10, 0],
      ],
      [
        [10, 10],
        [0, 10],
        [0, 0],
      ],
    ]);
    expect(rings).toEqual([
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
        [0, 0],
      ],
    ]);
  });

  it("drops pieces that never close", () => {
    expect(
      joinRings([
        [
          [0, 0],
          [1, 0],
        ],
        [
          [5, 5],
          [6, 6],
        ],
        [[9, 9]],
      ]),
    ).toEqual([]);
  });

  it("does not take a triangle drawn with three points for a closed ring", () => {
    expect(
      isClosed([
        [0, 0],
        [1, 0],
        [0, 0],
      ]),
    ).toBe(false);
  });
});

describe("overpassSchema", () => {
  it("reads nodes, ways and relations and fills missing tags", () => {
    const parsed = overpassSchema.parse({
      osm3s: { timestamp_osm_base: "2026-12-10T19:29:16Z" },
      elements: [
        { type: "node", id: 1, lat: 39.98, lon: -6.53 },
        { type: "way", id: 2, geometry: [{ lat: 39.98, lon: -6.53 }], tags: { highway: "steps" } },
        { type: "relation", id: 3, tags: { building: "yes" }, members: [{ type: "way", role: "outer" }] },
      ],
    });
    expect(parsed.elements[0]?.tags).toEqual({});
    expect(parsed.elements).toHaveLength(3);
  });
});
