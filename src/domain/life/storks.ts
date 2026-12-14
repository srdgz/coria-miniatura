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

export function storkAt(stork: Stork, time: number): StorkPose {
  const cycle = (((time + stork.offset) % stork.period) + stork.period) % stork.period;
  const rest = stork.period - stork.flight;
  const [nx, ny, nz] = stork.nest;
  if (cycle < rest) {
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

function flownSince(stork: Stork, shifted: number): number {
  const flightLength = Math.PI * 2 * stork.radius * stork.loops;
  const done = Math.floor(shifted / stork.period);
  const cycle = shifted - done * stork.period;
  const rest = stork.period - stork.flight;
  return done * flightLength + (cycle < rest ? 0 : ((cycle - rest) / stork.flight) * flightLength);
}

export function flownBy(stork: Stork, time: number): number {
  return flownSince(stork, Math.max(0, time) + stork.offset) - flownSince(stork, stork.offset);
}
