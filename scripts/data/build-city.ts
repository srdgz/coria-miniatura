import {
  WALL_THICKNESS_M,
  buildingHeight,
  greenKind,
  isCityWall,
  isRiver,
  isSquare,
  isWater,
  isWorship,
  roofShape,
  streetKind,
  streetWidth,
  wallHeight,
  type GreenKind,
  type StreetKind,
  type Tags,
} from "../../src/domain/city/classify.ts";
import { buildStreetGraph, largestComponent, splitAtJunctions } from "../../src/domain/city/graph.ts";
import { cityDataSchema, type Building, type CityData, type Street } from "../../src/domain/city/schema.ts";
import { clipLine, clipRing } from "../../src/domain/geo/clip.ts";
import {
  area,
  centroid,
  densify,
  pointInRing,
  radialEnvelope,
  removeDuplicates,
  simplifyLine,
  simplifyRing,
  withOrientation,
  type Bounds,
  type Vec2,
} from "../../src/domain/geo/polygon.ts";
import type { Bbox, Projection } from "../../src/domain/geo/projection.ts";
import { lowestUnder, type Heightmap } from "../../src/domain/terrain/heightmap.ts";
import { isClosed, joinRings, type LatLon, type Overpass, type OsmRelation } from "./osm.ts";

export type BuildCityInput = {
  readonly osm: Overpass;
  readonly terrain: Heightmap;
  readonly projection: Projection;
  readonly bbox: Bbox;
  readonly rect: Bounds;
};

const BUILDING_TOLERANCE_M = 0.3;
const OUTSKIRTS_TOLERANCE_M = 0.6;
const NATURE_TOLERANCE_M = 0.5;
const MIN_BUILDING_AREA_M2 = 6;
const MIN_AREA_M2 = 20;
const ENVELOPE_SECTORS = 90;
const FOOTING_SAMPLE_M = 2;

const round = (value: number) => Math.round(value * 100) / 100;
const roundPoint = ([x, z]: Vec2): Vec2 => [round(x), round(z)];
const roundAll = (points: readonly Vec2[]) => points.map(roundPoint);

function cleanRing(points: readonly Vec2[], rect: Bounds, tolerance: number, positive = true): Vec2[] | null {
  const clipped = clipRing(removeDuplicates(points), rect);
  if (clipped.length < 3) return null;
  const simplified = removeDuplicates(roundAll(simplifyRing(withOrientation(clipped, positive), tolerance)));
  return simplified.length >= 3 ? simplified : null;
}

function cleanLines(points: readonly Vec2[], rect: Bounds, tolerance: number): Vec2[][] {
  return clipLine(points, rect)
    .map((piece) => roundAll(simplifyLine(piece, tolerance)))
    .filter((piece) => piece.length > 1);
}

type Area = { id: number; tags: Tags; outer: Vec2[]; holes: Vec2[][] };

export function buildCity(input: BuildCityInput): CityData {
  const { osm, terrain, projection, rect } = input;
  const project = (position: LatLon): Vec2 => {
    const { x, z } = projection.toLocal(position);
    return [x, z];
  };
  const inside = ([x, z]: Vec2) => x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;

  const areas: Area[] = [];
  const wallWays: { id: number; tags: Tags; points: Vec2[] }[] = [];
  const streetWays: { id: number; tags: Tags; kind: StreetKind; points: Vec2[] }[] = [];
  const rivers: Vec2[][] = [];
  const treeRows: Vec2[][] = [];
  const trees: Vec2[] = [];
  const signals: Vec2[] = [];
  const viewpoints: Vec2[] = [];

  for (const element of osm.elements) {
    if (element.type === "node") {
      const point = project(element);
      if (!inside(point)) continue;
      if (element.tags.natural === "tree") trees.push(roundPoint(point));
      if (isSignal(element.tags)) signals.push(roundPoint(point));
      if (element.tags.tourism === "viewpoint") viewpoints.push(roundPoint(point));
      continue;
    }
    if (element.type === "relation") {
      areas.push(...relationAreas(element, project));
      continue;
    }
    const points = element.geometry.map(project);
    const { tags, id } = element;
    if (isCityWall(tags)) {
      wallWays.push({ id, tags, points });
      continue;
    }
    const kind = streetKind(tags);
    if (kind !== null && tags.tunnel === undefined) streetWays.push({ id, tags, kind, points });
    if (isRiver(tags)) rivers.push(...cleanLines(points, rect, NATURE_TOLERANCE_M));
    if (tags.natural === "tree_row") treeRows.push(...cleanLines(points, rect, NATURE_TOLERANCE_M));
    if (isClosed(points) && kind === null) areas.push({ id, tags, outer: points, holes: [] });
  }

  const wallPoints = wallWays.flatMap(({ points }) => densify(points, 4));
  const walledArea = roundAll(radialEnvelope(wallPoints, project(projection.origin), ENVELOPE_SECTORS));

  const buildings: Building[] = [];
  const water: Vec2[][] = [];
  const green: { kind: GreenKind; ring: Vec2[] }[] = [];
  const squares: { id: number; name: string; ring: Vec2[] }[] = [];

  for (const { id, tags, outer, holes } of areas) {
    if (tags.building !== undefined) {
      const building = makeBuilding({ id, tags, outer, holes }, rect, walledArea, terrain);
      if (building !== null) buildings.push(building);
      continue;
    }
    if (isSquare(tags)) {
      const square = cleanRing(outer, rect, BUILDING_TOLERANCE_M);
      if (square !== null) squares.push({ id, name: tags.name ?? "", ring: square });
      continue;
    }
    const ring = cleanRing(outer, rect, NATURE_TOLERANCE_M);
    if (ring === null || area(ring) < MIN_AREA_M2) continue;
    if (isWater(tags)) water.push(ring);
    const kind = greenKind(tags);
    if (kind !== null) green.push({ kind, ring });
  }

  const walls = wallWays.flatMap(({ id, tags, points }): CityData["walls"][number][] => {
    const common = { id, height: wallHeight(tags), thickness: WALL_THICKNESS_M };
    if (isClosed(points)) {
      const ring = cleanRing(points, rect, BUILDING_TOLERANCE_M);
      return ring === null ? [] : [{ ...common, outline: { type: "ring", points: ring } }];
    }
    return cleanLines(points, rect, BUILDING_TOLERANCE_M).map((line) => ({
      ...common,
      outline: { type: "line", points: line },
    }));
  });

  const streets = buildStreets(streetWays, rect);
  const streetGraph = largestComponent(buildStreetGraph(streets));

  return cityDataSchema.parse({
    meta: {
      source: "OpenStreetMap",
      fetchedAt: osm.osm3s.timestamp_osm_base,
      bbox: input.bbox,
      origin: projection.origin,
    },
    walledArea,
    buildings: buildings.sort((a, b) => a.id - b.id),
    walls,
    streets,
    streetGraph: {
      nodes: streetGraph.nodes,
      edges: streetGraph.edges.map(([from, to, length, kind]) => [from, to, round(length), kind]),
    },
    squares: squares.sort((a, b) => a.id - b.id),
    signals,
    viewpoints,
    nature: { trees, treeRows, green, water, river: rivers },
  });
}

function isSignal(tags: Tags): boolean {
  return tags.highway === "traffic_signals" || tags.crossing === "traffic_signals";
}

function relationAreas(relation: OsmRelation, project: (position: LatLon) => Vec2): Area[] {
  if (relation.tags.type !== "multipolygon") return [];
  const ringsOf = (role: string) =>
    joinRings(
      relation.members
        .filter((member) => member.role === role && member.geometry !== undefined)
        .map((member) => (member.geometry ?? []).map(project)),
    );
  const inners = ringsOf("inner");
  return ringsOf("outer").map((outer) => ({
    id: relation.id,
    tags: relation.tags,
    outer,
    holes: inners.filter((inner) => pointInRing(centroid(removeDuplicates(inner)), removeDuplicates(outer))),
  }));
}

function makeBuilding(
  { id, tags, outer, holes }: Area,
  rect: Bounds,
  walledArea: readonly Vec2[],
  terrain: Heightmap,
): Building | null {
  const center = centroid(removeDuplicates(outer));
  if (center[0] < rect.minX || center[0] > rect.maxX || center[1] < rect.minZ || center[1] > rect.maxZ)
    return null;
  const zone = pointInRing(center, walledArea) ? "intramuros" : "extramuros";
  const tolerance = zone === "intramuros" ? BUILDING_TOLERANCE_M : OUTSKIRTS_TOLERANCE_M;
  const footprint = cleanRing(outer, rect, tolerance);
  if (footprint === null || area(footprint) < MIN_BUILDING_AREA_M2) return null;
  const cleanHoles = holes
    .map((hole) => cleanRing(hole, rect, tolerance, false))
    .filter((hole): hole is Vec2[] => hole !== null && area(hole) >= MIN_BUILDING_AREA_M2);

  const footing = densify([...footprint, footprint[0] as Vec2], FOOTING_SAMPLE_M);
  return {
    id,
    footprint,
    holes: cleanHoles,
    base: round(lowestUnder(terrain, footing)),
    height: round(buildingHeight({ tags, area: area(footprint), zone, id })),
    roof: roofShape(tags, footprint, id),
    zone,
    ...(isWorship(tags) ? { worship: true as const } : {}),
  };
}

function isOneway(tags: Tags): boolean {
  return (
    tags.oneway === "yes" || tags.oneway === "1" || tags.oneway === "-1" || tags.junction === "roundabout"
  );
}

function buildStreets(
  ways: { id: number; tags: Tags; kind: StreetKind; points: Vec2[] }[],
  rect: Bounds,
): Street[] {
  const clipped = ways.flatMap((way) =>
    clipLine(
      removeDuplicates(way.tags.oneway === "-1" ? [...way.points].reverse() : way.points, 0),
      rect,
    ).map((line) => ({ ...way, line: roundAll(line) })),
  );
  const pieces = splitAtJunctions(clipped.map(({ line }) => line));
  return clipped.flatMap((way, index) =>
    (pieces[index] ?? []).map((piece) => ({
      id: way.id,
      ...(way.tags.name === undefined ? {} : { name: way.tags.name }),
      kind: way.kind,
      line: roundAll(simplifyLine(piece, BUILDING_TOLERANCE_M)),
      width: streetWidth(way.kind, way.tags),
      ...(way.tags.bridge === "yes" ? { bridge: true as const } : {}),
      ...(isOneway(way.tags) ? { oneway: true as const } : {}),
    })),
  );
}
