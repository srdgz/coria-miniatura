import type { LandmarkId } from "../landmarks/catalogue.ts";
import { travelled, type Traveller } from "./inhabitants.ts";
import { flownBy, type Stork } from "./storks.ts";

export const LIFE_KINDS = ["walker", "driver", "stork"] as const;

export type LifeKind = (typeof LIFE_KINDS)[number];

export type LifeRef = { readonly kind: LifeKind; readonly index: number };

export type Resident = LifeRef & {
  readonly seed: number;
  readonly place: LandmarkId;
  readonly speed: number;
  readonly distance: (time: number) => number;
};

export function travellerResidents(kind: "walker" | "driver", travellers: readonly Traveller[]): Resident[] {
  return travellers.map((traveller, index) => ({
    kind,
    index,
    seed: traveller.seed,
    place: traveller.destination,
    speed: traveller.speed,
    distance: (time) => travelled(traveller, time),
  }));
}

export function storkResidents(storks: readonly Stork[], homes: readonly LandmarkId[]): Resident[] {
  return storks.map((stork, index) => ({
    kind: "stork",
    index,
    seed: stork.seed,
    place: homes[stork.nestIndex] as LandmarkId,
    speed: (Math.PI * 2 * stork.radius * stork.loops) / stork.flight,
    distance: (time) => flownBy(stork, time),
  }));
}

export function sameResident(a: LifeRef | null, b: LifeRef | null): boolean {
  return a !== null && b !== null && a.kind === b.kind && a.index === b.index;
}

export function residentAfter(
  residents: readonly Resident[],
  current: LifeRef | null,
  roll: number,
): Resident | null {
  if (residents.length === 0) return null;
  const others = residents.filter((resident) => !sameResident(resident, current));
  const pool = others.length > 0 ? others : residents;
  return pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))] as Resident;
}
