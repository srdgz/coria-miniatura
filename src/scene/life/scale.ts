export function lifeScale(distance: number, scaleDistance: number, maxScale: number): number {
  return Math.min(maxScale, Math.max(1, distance / scaleDistance));
}
