import type { Vec2 } from "../geo/polygon.ts";

export const ZEBRAS: readonly Vec2[] = [
  [19.9, -235.4],
  [24.4, -222.4],
  [18, -249.7],
  [4.2, -211.5],
  [70.7, -192.4],
  [207.8, -237.9],
  [186, -217.7],
  [167.8, -192.6],
  [266.3, -231.1],
  [311.9, -207.6],
  [302.8, -193.8],
  [125.9, -142.3],
  [149.5, -121.3],
  [234.3, -131.7],
  [153.8, -125.5],
  [223.7, -104.7],
  [254.5, -155.3],
  [263.5, -147.8],
  [241.7, -124.1],
  [-28, -250.8],
  [215.3, -61.2],
  [225.2, 50.5],
  [-72.7, 185.2],
  [-259.1, 245.1],
];

export const SAME_CROSSING_M = 6;

export type Crossing = { readonly point: Vec2; readonly signal: boolean };

export function crossingsWith(signals: readonly Vec2[], zebras: readonly Vec2[] = ZEBRAS): Crossing[] {
  const near = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= SAME_CROSSING_M;
  return [
    ...signals.map((point) => ({ point, signal: true })),
    ...zebras
      .filter((zebra) => !signals.some((signal) => near(zebra, signal)))
      .map((point) => ({ point, signal: false })),
  ];
}
