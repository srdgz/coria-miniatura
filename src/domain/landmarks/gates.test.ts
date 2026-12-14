import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cityDataSchema } from "../city/schema.ts";
import { bufferLine, pointInRing, type Vec2 } from "../geo/polygon.ts";
import { ARCH, GATES, gateModel } from "./gates.ts";
import type { Site } from "./shapes.ts";

const walls = cityDataSchema
  .parse(city)
  .walls.map((wall) =>
    wall.outline.type === "ring" ? wall.outline.points : bufferLine(wall.outline.points, wall.thickness),
  );
const site: Site = { ground: () => 200, footprint: () => [], line: () => [] };

describe("gate openings", () => {
  it.each(GATES.map((gate) => [gate.id, gate] as const))(
    "leaves both arches of %s in front of the town walls",
    (_, gate) => {
      for (const opening of gateModel(site, gate).profiles) {
        const [x, z] = opening.origin;
        const [dx, dz] = opening.direction;
        for (const along of [-ARCH.half, 0, ARCH.half]) {
          const point: Vec2 = [x + dx * along, z + dz * along];
          expect(walls.some((wall) => pointInRing(point, wall))).toBe(false);
        }
      }
    },
  );
});
