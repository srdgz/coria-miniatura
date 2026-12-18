import { z } from "zod";
import { STREET_KINDS } from "./classify.ts";

const point = z.tuple([z.number(), z.number()]).readonly();
const ring = z.array(point).min(3).readonly();
const line = z.array(point).min(2).readonly();
const streetKind = z.enum(STREET_KINDS);

export const cityDataSchema = z
  .object({
    meta: z.object({
      source: z.literal("OpenStreetMap"),
      fetchedAt: z.string(),
      bbox: z.object({ south: z.number(), west: z.number(), north: z.number(), east: z.number() }),
      origin: z.object({ lat: z.number(), lon: z.number() }),
    }),
    walledArea: ring,
    buildings: z.array(
      z.object({
        id: z.number().int(),
        footprint: ring,
        holes: z.array(ring).readonly(),
        base: z.number(),
        height: z.number().positive(),
        roof: z.enum(["flat", "gabled", "side-hipped", "hipped", "pyramidal"]),
        zone: z.enum(["intramuros", "extramuros"]),
        worship: z.literal(true).optional(),
      }),
    ),
    walls: z.array(
      z.object({
        id: z.number().int(),
        outline: z.discriminatedUnion("type", [
          z.object({ type: z.literal("ring"), points: ring }),
          z.object({ type: z.literal("line"), points: line }),
        ]),
        height: z.number().positive(),
        thickness: z.number().positive(),
      }),
    ),
    streets: z.array(
      z.object({
        id: z.number().int(),
        name: z.string().optional(),
        kind: streetKind,
        line,
        width: z.number().positive(),
        bridge: z.literal(true).optional(),
        oneway: z.literal(true).optional(),
      }),
    ),
    streetGraph: z.object({
      nodes: z.array(point),
      edges: z.array(z.tuple([z.number().int(), z.number().int(), z.number().nonnegative(), streetKind])),
    }),
    squares: z.array(z.object({ id: z.number().int(), name: z.string(), ring })),
    signals: z.array(point),
    viewpoints: z.array(point),
    nature: z.object({
      trees: z.array(point),
      treeRows: z.array(line),
      green: z.array(z.object({ kind: z.enum(["grass", "orchard", "wood", "scrub", "farmland"]), ring })),
      water: z.array(ring),
      river: z.array(line),
    }),
  })
  .readonly();

export type CityData = z.infer<typeof cityDataSchema>;
export type Building = CityData["buildings"][number];
export type Wall = CityData["walls"][number];
export type Street = CityData["streets"][number];
export type GreenArea = CityData["nature"]["green"][number];
export type Square = CityData["squares"][number];
