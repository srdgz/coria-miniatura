import type { Vec2 } from "../geo/polygon.ts";
import { between, seeded } from "../random.ts";
import { FIESTA } from "./calendar.ts";

export const CAPAZO = { catchS: 60, fadeS: 600, square: 84764898 } as const;

export function capazoFlame(elapsed: number, plan = CAPAZO): number {
  if (elapsed < 0 || elapsed >= FIESTA.capazo.burnS) return 0;
  if (elapsed < plan.catchS) return elapsed / plan.catchS;
  const fading = FIESTA.capazo.burnS - plan.fadeS;
  if (elapsed < fading) return 1;
  return (FIESTA.capazo.burnS - elapsed) / plan.fadeS;
}

export type Onlooker = { readonly at: Vec2; readonly heading: number; readonly seed: number };

export function capazoRing(centre: Vec2, count: number, radius: number, seed: number): Onlooker[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + between(random, -0.05, 0.05);
    const reach = radius + between(random, -1.2, 1.8);
    const x = centre[0] + Math.sin(angle) * reach;
    const z = centre[1] + Math.cos(angle) * reach;
    return {
      at: [x, z],
      heading: Math.atan2(centre[0] - x, centre[1] - z),
      seed: Math.floor(random() * 1_000_000),
    };
  });
}
