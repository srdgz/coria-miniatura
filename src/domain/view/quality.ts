export const RESOLUTION_STEPS = [2, 1.5, 1] as const;

export function lowerResolution(current: number): number | null {
  return RESOLUTION_STEPS.find((step) => step < current - 0.01) ?? null;
}

export function framesPerSecond(frames: number, elapsedMs: number): number {
  return elapsedMs <= 0 ? 0 : Math.round((frames * 1000) / elapsedMs);
}
