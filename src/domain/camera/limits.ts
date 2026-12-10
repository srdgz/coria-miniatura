import type { Vec3 } from "./framing.ts";

export type CameraLimits = {
  readonly minDistance: number;
  readonly maxDistance: number;
  readonly minPolarAngle: number;
  readonly maxPolarAngle: number;
  readonly boundary: { readonly min: Vec3; readonly max: Vec3 };
};

export type LimitsInput = {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly top: number;
  readonly overviewDistance: number;
};

const DEG_TO_RAD = Math.PI / 180;
export const MIN_DISTANCE_M = 60;
export const MAX_DISTANCE_FACTOR = 1.6;
export const MIN_POLAR_DEG = 8;
export const MAX_POLAR_DEG = 78;

export function cameraLimits(input: LimitsInput): CameraLimits {
  return {
    minDistance: MIN_DISTANCE_M,
    maxDistance: Math.max(MIN_DISTANCE_M, input.overviewDistance * MAX_DISTANCE_FACTOR),
    minPolarAngle: MIN_POLAR_DEG * DEG_TO_RAD,
    maxPolarAngle: MAX_POLAR_DEG * DEG_TO_RAD,
    boundary: { min: [input.minX, 0, input.minZ], max: [input.maxX, input.top, input.maxZ] },
  };
}
