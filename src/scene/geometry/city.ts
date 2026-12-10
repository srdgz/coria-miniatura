import type { Building, Street, Wall } from "../../domain/city/schema.ts";
import { bufferLine, centroid, densify, lineLength, type Vec2 } from "../../domain/geo/polygon.ts";
import type { HeightAt, Prism } from "./builders.ts";

export const WALL_STEP_M = 2;
export const WALL_FOOTING_M = 2;

export function buildingPrism(building: Building, heightAt: HeightAt): Prism {
  const [x, z] = centroid(building.footprint);
  const top = heightAt(x, z) + building.height;
  return { outer: building.footprint, holes: building.holes, bottom: () => building.base, top: () => top };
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

export function bridgeHeight(street: Street, heightAt: HeightAt): HeightAt {
  const start = street.line[0] as Vec2;
  const end = street.line.at(-1) as Vec2;
  const startHeight = heightAt(...start);
  const endHeight = heightAt(...end);
  const length = lineLength(street.line) || 1;
  return (x, z) => {
    const along = Math.hypot(x - start[0], z - start[1]) / length;
    return startHeight + (endHeight - startHeight) * Math.min(1, along);
  };
}
