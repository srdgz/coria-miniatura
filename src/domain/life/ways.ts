import type { StreetKind } from "../city/classify.ts";
import type { Street } from "../city/schema.ts";
import { pointInRing, type Ring } from "../geo/polygon.ts";
import { BRIDGE_STREET, bridgeProfile } from "../landmarks/bridge.ts";
import type { Walkway } from "./network.ts";

export const WALKING_KINDS: ReadonlySet<StreetKind> = new Set([
  "pedestrian",
  "living",
  "footway",
  "steps",
  "path",
  "residential",
  "service",
]);

export const DRIVING_KINDS: ReadonlySet<StreetKind> = new Set([
  "primary",
  "secondary",
  "residential",
  "living",
  "service",
]);

export const DRIVING_PART_M = 300;

type Ground = (x: number, z: number) => number;

export function walkways(streets: readonly Street[], ground: Ground): Walkway[] {
  return streets.flatMap((street): Walkway[] => {
    if (!WALKING_KINDS.has(street.kind)) return [];
    const { id, kind, line } = street;
    if (street.bridge !== true) return [{ id, kind, line }];
    if (id !== BRIDGE_STREET) return [];
    return [{ id, kind, line, height: bridgeProfile(line, ground).deck }];
  });
}

export function isDriven(street: Street, walled: Ring): boolean {
  return (
    DRIVING_KINDS.has(street.kind) &&
    street.bridge !== true &&
    street.line.every((point) => !pointInRing(point, walled))
  );
}

export function driveways(streets: readonly Street[], walled: Ring): Walkway[] {
  return streets.flatMap((street): Walkway[] =>
    isDriven(street, walled)
      ? [{ id: street.id, kind: street.kind, line: street.line, ...(street.oneway ? { oneway: true } : {}) }]
      : [],
  );
}
