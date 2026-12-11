import { MERLON_HEIGHT_M, merlons } from "../../domain/city/battlements.ts";
import { ROOF_ALLOWANCE_M } from "../../domain/city/classify.ts";
import { roofPlanes } from "../../domain/city/roof.ts";
import type { Building, Street, Wall } from "../../domain/city/schema.ts";
import {
  bufferLine,
  centroid,
  densify,
  distance,
  lineLength,
  type Line,
  type Vec2,
} from "../../domain/geo/polygon.ts";
import type { HeightAt, Prism } from "./builders.ts";

export const WALL_STEP_M = 2;
export const WALL_FOOTING_M = 2;

export function buildingPrism(building: Building, heightAt: HeightAt): Prism {
  const [x, z] = centroid(building.footprint);
  const pitched = building.roof !== "flat";
  const eave = heightAt(x, z) + building.height - (pitched ? ROOF_ALLOWANCE_M : 0);
  return {
    outer: building.footprint,
    holes: building.holes,
    bottom: () => building.base,
    top: () => eave,
    roof: roofPlanes(building.footprint, building.roof, eave),
    ...(building.worship === true ? {} : { facade: { base: building.base, eave } }),
  };
}

export function wallPrism(wall: Wall, heightAt: HeightAt): Prism {
  const { points } = wall.outline;
  const outer =
    wall.outline.type === "ring"
      ? densify([...points, points[0] as Vec2], WALL_STEP_M).slice(0, -1)
      : bufferLine(densify(points, WALL_STEP_M), wall.thickness);
  return {
    outer,
    holes: [],
    bottom: (x, z) => heightAt(x, z) - WALL_FOOTING_M,
    top: (x, z) => heightAt(x, z) + wall.height,
  };
}

export const MERLON_SINK_M = 0.2;

export function merlonPrisms(wall: Wall, heightAt: HeightAt): Prism[] {
  const { points } = wall.outline;
  const outline = wall.outline.type === "ring" ? points : bufferLine(points, wall.thickness);
  const crest: HeightAt = (x, z) => heightAt(x, z) + wall.height;
  return merlons(outline).map((block) => ({
    outer: block,
    holes: [],
    bottom: (x, z) => crest(x, z) - MERLON_SINK_M,
    top: (x, z) => crest(x, z) + MERLON_HEIGHT_M,
  }));
}

export const BRIDGE_STEP_M = 2;
export const BRIDGE_DECK_M = 1.2;
export const BRIDGE_PARAPET_M = 0.8;
export const BRIDGE_MARGIN_M = 1;
export const BRIDGE_CLEARANCE_M = 1.5;
export const PIER_SPACING_M = 14;
export const PIER_LENGTH_M = 3;
export const PIER_FOOTING_M = 1;

export function bridgeDeck(street: Street, heightAt: HeightAt): HeightAt {
  const start = street.line[0] as Vec2;
  const end = street.line.at(-1) as Vec2;
  const startHeight = heightAt(...start);
  const endHeight = heightAt(...end);
  const length = distance(start, end) || 1;
  return (x, z) => {
    const along = Math.min(1, distance(start, [x, z]) / length);
    return startHeight + (endHeight - startHeight) * along;
  };
}

function pointAlong(line: Line, target: number): { point: Vec2; direction: Vec2 } {
  let walked = 0;
  for (let index = 1; index < line.length; index += 1) {
    const from = line[index - 1] as Vec2;
    const to = line[index] as Vec2;
    const length = distance(from, to);
    if (length > 0 && (walked + length >= target || index === line.length - 1)) {
      const t = Math.min(1, (target - walked) / length);
      return {
        point: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
        direction: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
      };
    }
    walked += length;
  }
  return { point: line[0] as Vec2, direction: [1, 0] };
}

export function bridgePrisms(street: Street, heightAt: HeightAt): Prism[] {
  const deck = bridgeDeck(street, heightAt);
  const width = street.width + BRIDGE_MARGIN_M;
  const underside: HeightAt = (x, z) => deck(x, z) - BRIDGE_DECK_M;
  const slab: Prism = {
    outer: bufferLine(densify(street.line, BRIDGE_STEP_M), width),
    holes: [],
    bottom: underside,
    top: (x, z) => deck(x, z) + BRIDGE_PARAPET_M,
  };
  const piers: Prism[] = [];
  const total = lineLength(street.line);
  for (let along = PIER_SPACING_M; along < total - PIER_SPACING_M / 2; along += PIER_SPACING_M) {
    const { point, direction } = pointAlong(street.line, along);
    if (underside(...point) - heightAt(...point) < BRIDGE_CLEARANCE_M) continue;
    const half = PIER_LENGTH_M / 2;
    const axis: Vec2[] = [
      [point[0] - direction[0] * half, point[1] - direction[1] * half],
      [point[0] + direction[0] * half, point[1] + direction[1] * half],
    ];
    piers.push({
      outer: bufferLine(axis, width),
      holes: [],
      bottom: (x, z) => heightAt(x, z) - PIER_FOOTING_M,
      top: underside,
    });
  }
  return [slab, ...piers];
}
