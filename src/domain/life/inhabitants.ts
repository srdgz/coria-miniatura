import type { Vec2 } from "../geo/polygon.ts";
import { LANDMARKS, type LandmarkId } from "../landmarks/catalogue.ts";
import { between, seeded, type Random } from "../random.ts";
import type { Network } from "./network.ts";
import { farthestFromStart, pathOf, sampleAt, wander, type Path, type Pose } from "./route.ts";

export type Traveller = {
  readonly path: Path;
  readonly speed: number;
  readonly offset: number;
  readonly seed: number;
  readonly destination: LandmarkId;
};

export type Crowd = {
  readonly count: number;
  readonly seed: number;
  readonly loop: readonly [min: number, max: number];
  readonly speed: readonly [min: number, max: number];
  readonly favour?: ((node: Vec2) => boolean) | undefined;
  readonly favoured?: number | undefined;
};

export const WALKERS: Omit<Crowd, "favour"> = {
  count: 60,
  seed: 1873,
  loop: [250, 700],
  speed: [1.05, 1.5],
  favoured: 0.75,
};

export const DRIVERS: Omit<Crowd, "favour"> = {
  count: 15,
  seed: 2412,
  loop: [600, 1400],
  speed: [6, 9],
};

export function nearestLandmark(point: Vec2): LandmarkId {
  let best = LANDMARKS[0] as (typeof LANDMARKS)[number];
  for (const landmark of LANDMARKS) {
    const [x, z] = landmark.anchor;
    const [bx, bz] = best.anchor;
    if (Math.hypot(x - point[0], z - point[1]) < Math.hypot(bx - point[0], bz - point[1])) best = landmark;
  }
  return best.id;
}

function startNode(network: Network, random: Random, crowd: Crowd, favourite: boolean): number {
  const all = network.nodes.map((_, node) => node);
  const favoured =
    crowd.favour === undefined ? [] : all.filter((node) => crowd.favour?.(network.nodes[node] as Vec2));
  const pool = favourite && favoured.length > 0 ? favoured : all;
  return pool[Math.floor(random() * pool.length)] as number;
}

export function populate(network: Network, crowd: Crowd): Traveller[] {
  if (network.nodes.length === 0) return [];
  const random = seeded(crowd.seed);
  return Array.from({ length: crowd.count }, (_, index) => {
    const favourite = index < Math.round(crowd.count * (crowd.favoured ?? 0));
    const start = startNode(network, random, crowd, favourite);
    const path = pathOf(network, wander(network, start, random, between(random, ...crowd.loop)));
    return {
      path,
      speed: between(random, ...crowd.speed),
      offset: random() * path.length,
      seed: Math.floor(random() * 1_000_000),
      destination: nearestLandmark(farthestFromStart(path)),
    };
  });
}

export function travellerAt(traveller: Traveller, time: number): Pose {
  return sampleAt(traveller.path, traveller.offset + traveller.speed * time);
}

export function travelled(traveller: Traveller, time: number): number {
  return traveller.speed * time;
}
