import type { CityData } from "../city/schema.ts";
import type { Line, Ring, Vec2 } from "../geo/polygon.ts";
import { projection } from "../model/area.ts";
import { BRIDGE_STREET, bridgeModel } from "./bridge.ts";
import { CASTLE_BUILDING, castleModel } from "./castle.ts";
import { CATHEDRAL_BUILDING, cathedralModel } from "./cathedral.ts";
import { CONVENT_BUILDING, SANTIAGO_BUILDING, conventModel, santiagoModel } from "./churches.ts";
import { JAIL_BUILDING, jailModel, sanPedroSquareModel } from "./civic.ts";
import {
  EPISCOPAL_JAIL_BUILDING,
  SEMINARY_BUILDING,
  episcopalJailModel,
  seminaryModel,
} from "./episcopal.ts";
import { gatesModel } from "./gates.ts";
import type { Ground, LandmarkModel, Site } from "./shapes.ts";

export type Category = "religious" | "defensive" | "engineering" | "civil" | "squares";

export type LandmarkId =
  | "cathedral"
  | "castle"
  | "walls"
  | "medieval-bridge"
  | "royal-jail"
  | "san-pedro-square"
  | "madre-de-dios-convent"
  | "santiago-church"
  | "conciliar-seminary"
  | "episcopal-jail";

export type Landmark = {
  readonly id: LandmarkId;
  readonly category: Category;
  readonly anchor: Vec2;
  readonly buildings: readonly number[];
  readonly streets: readonly number[];
  readonly model: (site: Site) => LandmarkModel;
};

export const LANDMARKS: readonly Landmark[] = [
  {
    id: "cathedral",
    category: "religious",
    anchor: [-48, 108],
    buildings: [CATHEDRAL_BUILDING],
    streets: [],
    model: cathedralModel,
  },
  {
    id: "castle",
    category: "defensive",
    anchor: [-12, -163],
    buildings: [CASTLE_BUILDING],
    streets: [],
    model: castleModel,
  },
  { id: "walls", category: "defensive", anchor: [133, -83], buildings: [], streets: [], model: gatesModel },
  {
    id: "medieval-bridge",
    category: "engineering",
    anchor: [-51, 274],
    buildings: [],
    streets: [BRIDGE_STREET],
    model: bridgeModel,
  },
  {
    id: "royal-jail",
    category: "civil",
    anchor: [25, -19],
    buildings: [JAIL_BUILDING],
    streets: [],
    model: jailModel,
  },
  {
    id: "san-pedro-square",
    category: "squares",
    anchor: [118, -50],
    buildings: [],
    streets: [],
    model: sanPedroSquareModel,
  },
  {
    id: "madre-de-dios-convent",
    category: "religious",
    anchor: [60, -55],
    buildings: [CONVENT_BUILDING],
    streets: [],
    model: conventModel,
  },
  {
    id: "santiago-church",
    category: "religious",
    anchor: [0, -52],
    buildings: [SANTIAGO_BUILDING],
    streets: [],
    model: santiagoModel,
  },
  {
    id: "conciliar-seminary",
    category: "religious",
    anchor: [62, 92],
    buildings: [SEMINARY_BUILDING],
    streets: [],
    model: seminaryModel,
  },
  {
    id: "episcopal-jail",
    category: "civil",
    anchor: [76, 51],
    buildings: [EPISCOPAL_JAIL_BUILDING],
    streets: [],
    model: episcopalJailModel,
  },
];

export function replacedBuildings(): ReadonlySet<number> {
  return new Set(LANDMARKS.flatMap((landmark) => landmark.buildings));
}

export function replacedStreets(): ReadonlySet<number> {
  return new Set(LANDMARKS.flatMap((landmark) => landmark.streets));
}

export function createSite(city: Pick<CityData, "buildings" | "streets">, ground: Ground): Site {
  const footprints = new Map<number, Ring>(
    city.buildings.map((building) => [building.id, building.footprint]),
  );
  const lines = new Map<number, Line>(city.streets.map((street) => [street.id, street.line]));
  const find = <T>(table: ReadonlyMap<number, T>, kind: string, id: number): T => {
    const found = table.get(id);
    if (found === undefined) throw new Error(`The city data has no ${kind} ${String(id)}`);
    return found;
  };
  return {
    ground,
    footprint: (id) => find(footprints, "building", id),
    line: (id) => find(lines, "street", id),
  };
}

export const CATEGORIES: readonly Category[] = ["religious", "defensive", "engineering", "civil", "squares"];

export function landmarkById(id: LandmarkId): Landmark {
  return LANDMARKS.find((landmark) => landmark.id === id) as Landmark;
}

export function landmarkNumber(id: LandmarkId): number {
  return LANDMARKS.findIndex((landmark) => landmark.id === id) + 1;
}

export function neighbours(id: LandmarkId): { readonly previous: LandmarkId; readonly next: LandmarkId } {
  const index = landmarkNumber(id) - 1;
  const count = LANDMARKS.length;
  return {
    previous: (LANDMARKS[(index - 1 + count) % count] as Landmark).id,
    next: (LANDMARKS[(index + 1) % count] as Landmark).id,
  };
}

export function inCategory(category: Category): Landmark[] {
  return LANDMARKS.filter((landmark) => landmark.category === category);
}

export function isDimmed(
  landmark: Pick<Landmark, "id" | "category">,
  filter: Category | null,
  open: LandmarkId | null = null,
): boolean {
  if (open !== null) return landmark.id !== open;
  return filter !== null && landmark.category !== filter;
}

const COORDINATE_DECIMALS = 6;

export function directionsUrl(landmark: Pick<Landmark, "anchor">): string {
  const [x, z] = landmark.anchor;
  const { lat, lon } = projection.toGeo({ x, z });
  const latitude = lat.toFixed(COORDINATE_DECIMALS);
  const longitude = lon.toFixed(COORDINATE_DECIMALS);
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`;
}

export const DISTANCE_STEP_M = 10;

export function distanceBetween(from: LandmarkId, to: LandmarkId): number {
  const [ax, az] = landmarkById(from).anchor;
  const [bx, bz] = landmarkById(to).anchor;
  return Math.round(Math.hypot(bx - ax, bz - az) / DISTANCE_STEP_M) * DISTANCE_STEP_M;
}

export function othersByDistance(id: LandmarkId): { readonly id: LandmarkId; readonly metres: number }[] {
  return LANDMARKS.filter((landmark) => landmark.id !== id)
    .map((landmark) => ({ id: landmark.id, metres: distanceBetween(id, landmark.id) }))
    .sort((a, b) => a.metres - b.metres);
}

export function coordinatesOf(id: LandmarkId): { readonly lat: number; readonly lon: number } {
  const [x, z] = landmarkById(id).anchor;
  return projection.toGeo({ x, z });
}
