import { allInsideDisc, type Disc } from "../model/area.ts";
import type { CityData } from "./schema.ts";

export const CROP_INSET_M = 3;

export type CroppedCity = Pick<CityData, "buildings" | "streets" | "walls">;

export function cropCity(city: CroppedCity, disc: Disc, inset = CROP_INSET_M): CroppedCity {
  return {
    buildings: city.buildings.filter((building) => allInsideDisc(disc, building.footprint, inset)),
    streets: city.streets.filter((street) => allInsideDisc(disc, street.line, inset)),
    walls: city.walls.filter((wall) => allInsideDisc(disc, wall.outline.points, inset)),
  };
}
