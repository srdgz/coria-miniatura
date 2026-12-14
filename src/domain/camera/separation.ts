export type SeparationInput = {
  readonly gapM: number;
  readonly viewportPx: number;
  readonly fovDeg: number;
  readonly minPx: number;
};

export function separatingDistance({ gapM, viewportPx, fovDeg, minPx }: SeparationInput): number {
  return (gapM * viewportPx) / (2 * Math.tan((fovDeg * Math.PI) / 360) * minPx);
}

export function nearestGap(points: readonly (readonly [number, number])[]): number {
  let nearest = Number.POSITIVE_INFINITY;
  points.forEach(([ax, az], i) => {
    points.forEach(([bx, bz], j) => {
      if (j > i) nearest = Math.min(nearest, Math.hypot(ax - bx, az - bz));
    });
  });
  return nearest;
}
