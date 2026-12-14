import { centroid, type Ring } from "../geo/polygon.ts";
import { block, combine, spot, type LandmarkModel, type Site } from "./shapes.ts";

export const JAIL_BUILDING = 645338976;
export const JAIL_HEIGHT_M = 12;
export const JAIL_ROOF_RISE_M = 3.5;

export function jailModel(site: Site): LandmarkModel {
  const footprint = site.footprint(JAIL_BUILDING);
  const reference = site.ground(...centroid(footprint));
  return combine({
    solids: [
      block(site.ground, reference, footprint, {
        to: JAIL_HEIGHT_M,
        roof: { kind: "hipped", pitch: 25, maxRise: JAIL_ROOF_RISE_M },
        wall: "ashlar",
        top: "tile",
        windows: true,
      }),
    ],
    flags: [spot(centroid(footprint), reference + JAIL_HEIGHT_M + JAIL_ROOF_RISE_M)],
  });
}

export const SAN_PEDRO_SQUARE: Ring = [
  [89.9, -54.4],
  [95.6, -56.9],
  [117.2, -66.7],
  [122.2, -72.6],
  [130.9, -82],
  [135.5, -78.9],
  [127.3, -69.1],
  [131.3, -64.6],
  [129, -60.7],
  [124.5, -46.1],
  [121.1, -30.2],
  [117.3, -12.7],
  [115.4, -13.6],
  [116.5, -27.1],
  [109.9, -34.7],
  [95.2, -51.5],
  [91.8, -52.5],
];

export const PAVING_LIFT_M = 0.3;

export function sanPedroSquareModel(): LandmarkModel {
  return combine({ pavings: [{ outer: SAN_PEDRO_SQUARE, lift: PAVING_LIFT_M, tone: "paving" }] });
}
