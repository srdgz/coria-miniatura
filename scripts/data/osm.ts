import { z } from "zod";
import type { Vec2 } from "../../src/domain/geo/polygon.ts";

const latLon = z.object({ lat: z.number(), lon: z.number() });
const tags = z.record(z.string(), z.string()).default({});

const osmNode = z.object({ type: z.literal("node"), id: z.number(), lat: z.number(), lon: z.number(), tags });
const osmWay = z.object({ type: z.literal("way"), id: z.number(), geometry: z.array(latLon), tags });
const osmRelation = z.object({
  type: z.literal("relation"),
  id: z.number(),
  tags,
  members: z.array(
    z.object({
      type: z.string(),
      role: z.string(),
      geometry: z.array(latLon).optional(),
    }),
  ),
});

export const overpassSchema = z.object({
  osm3s: z.object({ timestamp_osm_base: z.string() }),
  elements: z.array(z.discriminatedUnion("type", [osmNode, osmWay, osmRelation])),
});

export type Overpass = z.infer<typeof overpassSchema>;
export type OsmNode = z.infer<typeof osmNode>;
export type OsmWay = z.infer<typeof osmWay>;
export type OsmRelation = z.infer<typeof osmRelation>;
export type LatLon = z.infer<typeof latLon>;

const keyOf = ([x, z]: Vec2) => `${x.toFixed(3)}:${z.toFixed(3)}`;

export function isClosed(points: readonly Vec2[]): boolean {
  const first = points[0];
  const last = points.at(-1);
  return points.length > 3 && first !== undefined && last !== undefined && keyOf(first) === keyOf(last);
}

export function joinRings(parts: readonly (readonly Vec2[])[]): Vec2[][] {
  const rings: Vec2[][] = [];
  const open: Vec2[][] = [];
  for (const part of parts) {
    if (isClosed(part)) rings.push([...part]);
    else if (part.length > 1) open.push([...part]);
  }

  while (open.length > 0) {
    let current = open.shift() as Vec2[];
    let extended = true;
    while (!isClosed(current) && extended) {
      extended = false;
      const end = keyOf(current.at(-1) as Vec2);
      for (let index = 0; index < open.length; index += 1) {
        const candidate = open[index] as Vec2[];
        const startsHere = keyOf(candidate[0] as Vec2) === end;
        const endsHere = keyOf(candidate.at(-1) as Vec2) === end;
        if (!startsHere && !endsHere) continue;
        const next = startsHere ? candidate : [...candidate].reverse();
        current = [...current, ...next.slice(1)];
        open.splice(index, 1);
        extended = true;
        break;
      }
    }
    if (isClosed(current)) rings.push(current);
  }
  return rings;
}
