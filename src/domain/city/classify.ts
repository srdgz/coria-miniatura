import { orientedBox, type Ring } from "../geo/polygon.ts";

export type Tags = Readonly<Record<string, string>>;

export const STREET_KINDS = [
  "primary",
  "secondary",
  "residential",
  "living",
  "pedestrian",
  "steps",
  "footway",
  "service",
  "path",
] as const;

export type StreetKind = (typeof STREET_KINDS)[number];

const HIGHWAY_TO_KIND: Readonly<Record<string, StreetKind>> = {
  trunk: "primary",
  primary: "primary",
  primary_link: "primary",
  secondary: "secondary",
  secondary_link: "secondary",
  tertiary: "secondary",
  tertiary_link: "secondary",
  unclassified: "residential",
  residential: "residential",
  living_street: "living",
  pedestrian: "pedestrian",
  steps: "steps",
  footway: "footway",
  cycleway: "footway",
  service: "service",
  track: "path",
  path: "path",
};

export function streetKind(tags: Tags): StreetKind | null {
  const highway = tags.highway;
  if (highway === undefined || tags.area === "yes") return null;
  return HIGHWAY_TO_KIND[highway] ?? null;
}

const STREET_WIDTH_M: Readonly<Record<StreetKind, number>> = {
  primary: 9,
  secondary: 7.5,
  residential: 6,
  living: 4.5,
  pedestrian: 5,
  steps: 3,
  footway: 2.5,
  service: 4,
  path: 2,
};

export function streetWidth(kind: StreetKind, tags: Tags = {}): number {
  const tagged = Number.parseFloat(tags.width ?? "");
  return Number.isFinite(tagged) && tagged > 0 ? tagged : STREET_WIDTH_M[kind];
}

const VEHICLE_KINDS: ReadonlySet<StreetKind> = new Set(["primary", "secondary", "residential", "service"]);

export function allowsVehicles(kind: StreetKind): boolean {
  return VEHICLE_KINDS.has(kind);
}

export type Zone = "intramuros" | "extramuros";

export const LEVEL_HEIGHT_M = 3.2;
export const ROOF_ALLOWANCE_M = 1;

function tagNumber(tags: Tags, key: string): number | null {
  const value = Number.parseFloat((tags[key] ?? "").replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function deterministicUnit(id: number): number {
  const hash = Math.imul(id ^ (id >>> 16), 0x45d9f3b) >>> 0;
  return (hash % 1000) / 1000;
}

const WORSHIP_HEIGHT_M: Readonly<Record<string, number>> = { cathedral: 20, church: 14, chapel: 8 };

export function buildingHeight(input: { tags: Tags; area: number; zone: Zone; id: number }): number {
  const height = tagNumber(input.tags, "height");
  if (height !== null) return height;
  const levels = tagNumber(input.tags, "building:levels");
  if (levels !== null) return levels * LEVEL_HEIGHT_M + ROOF_ALLOWANCE_M;
  const worship = WORSHIP_HEIGHT_M[input.tags.building ?? ""];
  if (worship !== undefined) return worship;

  const [minLevels, maxLevels] = input.zone === "intramuros" ? [2, 3] : [1, 4];
  const bySize = input.area < 40 ? 0 : input.area < 120 ? 0.35 : 0.7;
  const unit = Math.min(1, bySize + deterministicUnit(input.id) * 0.3);
  const estimated = Math.round(minLevels + unit * (maxLevels - minLevels));
  return estimated * LEVEL_HEIGHT_M + ROOF_ALLOWANCE_M;
}

export type RoofShape = "flat" | "gabled" | "side-hipped" | "hipped" | "pyramidal";

const ROOF_TAGS: Readonly<Record<string, RoofShape>> = {
  flat: "flat",
  gabled: "gabled",
  side_hipped: "side-hipped",
  hipped: "hipped",
  pyramidal: "pyramidal",
};

export function roofShape(tags: Tags, footprint: Ring, id: number): RoofShape {
  const tagged = ROOF_TAGS[tags["roof:shape"] ?? ""];
  if (tagged !== undefined) return tagged;
  const box = orientedBox(footprint);
  if (box.width === 0) return "flat";
  if (box.length / box.width < 1.35) return "hipped";
  const unit = deterministicUnit(id);
  return unit < 0.45 ? "gabled" : unit < 0.75 ? "side-hipped" : "hipped";
}

export type GreenKind = "grass" | "orchard" | "wood" | "scrub" | "farmland";

const LANDUSE_GREEN: Readonly<Record<string, GreenKind>> = {
  grass: "grass",
  meadow: "grass",
  greenfield: "grass",
  village_green: "grass",
  recreation_ground: "grass",
  orchard: "orchard",
  vineyard: "orchard",
  forest: "wood",
  farmland: "farmland",
};

const NATURAL_GREEN: Readonly<Record<string, GreenKind>> = {
  wood: "wood",
  scrub: "scrub",
  grassland: "grass",
};

export function greenKind(tags: Tags): GreenKind | null {
  return LANDUSE_GREEN[tags.landuse ?? ""] ?? NATURAL_GREEN[tags.natural ?? ""] ?? null;
}

export function isWater(tags: Tags): boolean {
  return tags.natural === "water";
}

export function isRiver(tags: Tags): boolean {
  return tags.waterway === "river";
}

export function isSquare(tags: Tags): boolean {
  return tags.highway === "pedestrian" && tags.area === "yes" && tags.name !== undefined;
}

export function isWorship(tags: Tags): boolean {
  return tags.amenity === "place_of_worship" || (tags.building ?? "") in WORSHIP_HEIGHT_M;
}

export function isCityWall(tags: Tags): boolean {
  return tags.barrier === "city_wall";
}

export const WALL_HEIGHT_M = 9;
export const WALL_THICKNESS_M = 2.6;

export function wallHeight(tags: Tags): number {
  return tagNumber(tags, "height") ?? WALL_HEIGHT_M;
}
