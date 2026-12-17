import { between, seeded } from "../random.ts";
import type { Vec3 } from "./network.ts";

export type Stork = {
  readonly nest: Vec3;
  readonly nestIndex: number;
  readonly period: number;
  readonly offset: number;
  readonly flight: number;
  readonly radius: number;
  readonly climb: number;
  readonly loops: number;
  readonly bearing: number;
  readonly seed: number;
};

export type StorkPose = {
  readonly position: Vec3;
  readonly heading: number;
  readonly flap: number;
  readonly flying: boolean;
};

export const STORKS = { count: 8, seed: 905 } as const;
export const FLAP_HZ = 2.2;
export const FLAPPING_SHARE = 0.14;
export const GLIDE_FLAP = 0.12;
export const CLATTER_EVERY = 6;

export type Clatter = { readonly at: number; readonly nest: Vec3 };

export function settleStorks(nests: readonly Vec3[], count = STORKS.count, seed = STORKS.seed): Stork[] {
  if (nests.length === 0) return [];
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    const nestIndex = index % nests.length;
    const flight = between(random, 40, 70);
    return {
      nest: nests[nestIndex] as Vec3,
      nestIndex,
      period: flight + between(random, 25, 60),
      offset: between(random, 0, 120),
      flight,
      radius: between(random, 45, 95),
      climb: between(random, 22, 48),
      loops: 1 + Math.floor(random() * 2),
      bearing: random() * Math.PI * 2,
      seed: Math.floor(random() * 1_000_000),
    };
  });
}

function cycleAt(stork: Stork, time: number): number {
  return (((time + stork.offset) % stork.period) + stork.period) % stork.period;
}

function roosting(stork: Stork, time: number, nightfall: number | null): boolean {
  if (nightfall === null || time < nightfall) return false;
  const rest = stork.period - stork.flight;
  const atNightfall = cycleAt(stork, nightfall);
  return atNightfall < rest || time >= nightfall + stork.period - atNightfall;
}

export function storkAt(stork: Stork, time: number, nightfall: number | null = null): StorkPose {
  const cycle = cycleAt(stork, time);
  const rest = stork.period - stork.flight;
  const [nx, ny, nz] = stork.nest;
  if (cycle < rest || roosting(stork, time, nightfall)) {
    return {
      position: stork.nest,
      heading: stork.bearing + Math.sin(time * 0.3 + stork.seed) * 0.6,
      flap: 0,
      flying: false,
    };
  }
  const progress = (cycle - rest) / stork.flight;
  const angle = stork.bearing + Math.PI * 2 * stork.loops * progress;
  const cx = nx + Math.cos(stork.bearing) * stork.radius;
  const cz = nz + Math.sin(stork.bearing) * stork.radius;
  const position: Vec3 = [
    cx - Math.cos(angle) * stork.radius,
    ny + (stork.climb * (1 - Math.cos(Math.PI * 2 * progress))) / 2,
    cz - Math.sin(angle) * stork.radius,
  ];
  const strength = progress < FLAPPING_SHARE || progress > 1 - FLAPPING_SHARE ? 1 : GLIDE_FLAP;
  return {
    position,
    heading: Math.atan2(Math.sin(angle), -Math.cos(angle)),
    flap: Math.sin(time * Math.PI * 2 * FLAP_HZ) * strength,
    flying: true,
  };
}

export function clattersBetween(
  storks: readonly Stork[],
  from: number,
  to: number,
  night: boolean,
): Clatter[] {
  if (night) return [];
  return storks
    .flatMap((stork) => {
      const landings: Clatter[] = [];
      for (let landing = Math.ceil((from + stork.offset) / stork.period); ; landing += 1) {
        const at = landing * stork.period - stork.offset;
        if (at > to) break;
        if (at > from && landing % CLATTER_EVERY === stork.seed % CLATTER_EVERY)
          landings.push({ at, nest: stork.nest });
      }
      return landings;
    })
    .sort((a, b) => a.at - b.at);
}
