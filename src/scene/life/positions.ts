import { Vector3 } from "three";
import type { LifeKind, LifeRef } from "../../domain/life/residents.ts";

export const lifePositions: Record<LifeKind, Vector3[]> = { walker: [], driver: [], stork: [] };

export function sizePositions(kind: LifeKind, count: number): void {
  lifePositions[kind] = Array.from({ length: count }, () => new Vector3());
}

export function positionOf(ref: LifeRef): Vector3 | undefined {
  return lifePositions[ref.kind][ref.index];
}
