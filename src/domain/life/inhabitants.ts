import type { Vec2 } from "../geo/polygon.ts";
import { between, seeded, type Random } from "../random.ts";
import type { Network } from "./network.ts";
import { pathOf, sampleAt, wander, type Path, type Pose, type Step } from "./route.ts";
import { travelledAt, type Stop } from "./signals.ts";

export type Traveller = {
  readonly path: Path;
  readonly speed: number;
  readonly offset: number;
  readonly seed: number;
  readonly stops: readonly Stop[];
};

export type Crowd = {
  readonly count: number;
  readonly seed: number;
  readonly loop: readonly [min: number, max: number];
  readonly speed: readonly [min: number, max: number];
  readonly favour?: ((node: Vec2) => boolean) | undefined;
  readonly favoured?: number | undefined;
  readonly through?: number | undefined;
};

export const WALKERS: Omit<Crowd, "favour"> = {
  count: 60,
  seed: 1873,
  loop: [250, 700],
  speed: [1.05, 1.5],
  favoured: 0.75,
};

export const CROSSERS: Omit<Crowd, "favour" | "through"> = {
  count: 6,
  seed: 3307,
  loop: [200, 500],
  speed: [1.05, 1.4],
};

export const VANS: Omit<Crowd, "favour"> = {
  count: 4,
  seed: 5120,
  loop: [600, 1400],
  speed: [5, 7],
};

export const DRIVERS: Omit<Crowd, "favour"> = {
  count: 24,
  seed: 2412,
  loop: [600, 1400],
  speed: [6, 9],
};

function startNode(network: Network, random: Random, crowd: Crowd, favourite: boolean): number {
  const all = network.nodes.map((_, node) => node);
  const favoured =
    crowd.favour === undefined ? [] : all.filter((node) => crowd.favour?.(network.nodes[node] as Vec2));
  const pool = favourite && favoured.length > 0 ? favoured : all;
  return pool[Math.floor(random() * pool.length)] as number;
}

function crossings(network: Network, street: number | undefined): number[] {
  if (street === undefined) return [];
  return network.links.flatMap((link, index) => (link.street === street ? [index] : []));
}

export type Journey = {
  readonly steps: readonly Step[];
  readonly speed: number;
  readonly start: number;
  readonly seed: number;
};

export function journeys(network: Network, crowd: Crowd): Journey[] {
  if (network.nodes.length === 0) return [];
  const random = seeded(crowd.seed);
  const through = crossings(network, crowd.through);
  if (crowd.through !== undefined && through.length === 0) return [];
  return Array.from({ length: crowd.count }, (_, index) => {
    const loop = between(random, ...crowd.loop);
    const steps =
      through.length > 0
        ? crossing(network, through[index % through.length] as number, index % 2 === 0, random, loop)
        : wander(
            network,
            startNode(network, random, crowd, index < Math.round(crowd.count * (crowd.favoured ?? 0))),
            random,
            loop,
          );
    return {
      steps,
      speed: between(random, ...crowd.speed),
      start: random(),
      seed: Math.floor(random() * 1_000_000),
    };
  });
}

export function populate(
  network: Network,
  crowd: Crowd,
  stopsFor: (steps: readonly Step[]) => Stop[] = () => [],
): Traveller[] {
  return journeys(network, crowd).map(({ steps, speed, start, seed }) => {
    const path = pathOf(network, steps);
    return { path, speed, offset: start * path.length, seed, stops: stopsFor(steps) };
  });
}

function crossing(network: Network, link: number, forward: boolean, random: Random, loop: number) {
  const { from, to } = network.links[link] as Network["links"][number];
  return wander(network, forward ? from : to, random, loop, link);
}

const progress = new WeakMap<Traveller, { readonly time: number; readonly travelled: number }>();

export function travellerAt(traveller: Traveller, time: number): Pose {
  if (traveller.stops.length === 0)
    return sampleAt(traveller.path, traveller.offset + traveller.speed * time);
  const known = progress.get(traveller);
  const start = known !== undefined && known.time <= time ? known : { time: 0, travelled: traveller.offset };
  const { travelled, settled } = travelledAt(
    traveller.stops,
    traveller.path.length,
    traveller.speed,
    start,
    time,
  );
  progress.set(traveller, settled);
  return sampleAt(traveller.path, travelled);
}
