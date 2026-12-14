import type { Disc } from "../model/area.ts";
import { between, seeded } from "../random.ts";

export type Cloud = {
  readonly lane: number;
  readonly size: number;
  readonly altitude: number;
  readonly speed: number;
  readonly phase: number;
  readonly seed: number;
};

export type CloudPose = { readonly x: number; readonly z: number; readonly opacity: number };

export const WIND_BEARING = 0.35;
export const CLOUDS = { count: 5, seed: 77 } as const;
export const CLOUD_ALTITUDE_M = 140;

export function cloudSpan(disc: Disc, size: number): number {
  return 2 * (disc.radius + size);
}

export function formClouds(disc: Disc, count = CLOUDS.count, seed = CLOUDS.seed): Cloud[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    const size = between(random, 70, 130);
    return {
      lane: ((index + 0.5) / count - 0.5) * disc.radius * 1.6 + between(random, -25, 25),
      size,
      altitude: CLOUD_ALTITUDE_M + between(random, -15, 25),
      speed: between(random, 2.5, 4.5),
      phase: random() * cloudSpan(disc, size),
      seed: Math.floor(random() * 1_000_000),
    };
  });
}

export function cloudAt(cloud: Cloud, disc: Disc, time: number): CloudPose {
  const span = cloudSpan(disc, cloud.size);
  const along = ((((cloud.phase + cloud.speed * time) % span) + span) % span) - span / 2;
  const windX = Math.cos(WIND_BEARING);
  const windZ = Math.sin(WIND_BEARING);
  const x = disc.centerX + windX * along - windZ * cloud.lane;
  const z = disc.centerZ + windZ * along + windX * cloud.lane;
  const away = Math.hypot(x - disc.centerX, z - disc.centerZ);
  const opacity = Math.min(1, Math.max(0, (disc.radius + cloud.size * 0.2 - away) / (cloud.size * 0.6)));
  return { x, z, opacity };
}
