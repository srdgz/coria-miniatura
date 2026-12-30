import type { Vec2 } from "../geo/polygon.ts";
import { facadeIndex, type Facades } from "./facades.ts";
import { journeys, type Crowd } from "./inhabitants.ts";
import type { Link, Network, Vec3 } from "./network.ts";
import { measurePath, pathOf, sampleAt, shiftPath, stepStarts, type Path, type Step } from "./route.ts";
import { lightAt, type Place, type Signal } from "./signals.ts";

export const TRAFFIC = {
  stepS: 0.1,
  warmS: 20,
  lookM: 30,
  crossM: 2.4,
  passM: 1.6,
  oncoming: -0.95,
  conflictM: 15,
  sampleM: 1.5,
  crawl: 0.5,
  lockM: 1,
  gapM: 1.5,
  accel: 2.5,
  brake: 6,
  laneM: 1.7,
  facadeM: 1.9,
  laneStepM: 0.25,
  stopM: 7,
  yieldM: 6,
  amberM: 2,
} as const;

export type Mark = { readonly at: number; readonly index: number };

export type Vehicle = {
  readonly path: Path;
  readonly speed: number;
  readonly offset: number;
  readonly seed: number;
  readonly length: number;
  readonly lights: readonly Mark[];
  readonly zebras: readonly Mark[];
};

export type Fleet = { readonly crowd: Crowd; readonly length: number };

export type Traffic = {
  readonly time: number;
  readonly travelled: readonly number[];
  readonly speeds: readonly number[];
};

export function laneOffset(width: number, oneway: boolean): number {
  return oneway ? 0 : Math.min(TRAFFIC.laneM, width / 4);
}

function marksOn(
  network: Network,
  steps: readonly Step[],
  starts: readonly number[],
  path: Path,
  places: readonly (Place | undefined)[],
  before: number,
): Mark[] {
  const marks: Mark[] = [];
  steps.forEach(({ link }, step) => {
    places.forEach((place, index) => {
      if (place?.link !== link) return;
      const first = starts[step] as number;
      const count = (network.links[link] as Link).points.length;
      let best = first;
      for (let point = first; point < first + count; point += 1) {
        const [x, , z] = path.points[point] as Vec3;
        const [bx, , bz] = path.points[best] as Vec3;
        const [px, , pz] = place.position;
        if (Math.hypot(x - px, z - pz) < Math.hypot(bx - px, bz - pz)) best = point;
      }
      marks.push({ at: Math.max(0, (path.distances[best] as number) - before), index });
    });
  });
  return marks.sort((a, b) => a.at - b.at);
}

export function drive(
  network: Network,
  fleets: readonly Fleet[],
  lights: readonly Signal[],
  zebras: readonly (Place | undefined)[],
  sideOf: (link: Link) => number,
  facades: Facades = facadeIndex([]),
): Vehicle[] {
  const clear = (centre: Vec3, shifted: Vec3): Vec3 => {
    const dx = shifted[0] - centre[0];
    const dz = shifted[2] - centre[2];
    const span = Math.hypot(dx, dz);
    for (let reach = span; reach > 0; reach -= TRAFFIC.laneStepM) {
      const point: Vec3 = [centre[0] + (dx * reach) / span, shifted[1], centre[2] + (dz * reach) / span];
      if (facades.clear([point[0], point[2]], TRAFFIC.facadeM)) return point;
    }
    return centre;
  };
  return fleets.flatMap(({ crowd, length }) =>
    journeys(network, crowd).map(({ steps, speed, start, seed }): Vehicle => {
      const starts = stepStarts(network, steps);
      const centre = pathOf(network, steps);
      const shifted = shiftPath(
        centre,
        starts,
        steps.map(({ link }) => sideOf(network.links[link] as Link)),
      );
      const path = measurePath(
        shifted.points.map((point, index) => clear(centre.points[index] as Vec3, point)),
        shifted.streets,
      );
      return {
        path,
        speed,
        offset: start * path.length,
        seed,
        length,
        lights: marksOn(network, steps, starts, path, lights, TRAFFIC.stopM),
        zebras: marksOn(network, steps, starts, path, zebras, TRAFFIC.yieldM),
      };
    }),
  );
}

export function startTraffic(vehicles: readonly Vehicle[], time: number): Traffic {
  return {
    time,
    travelled: vehicles.map(({ offset, speed, path }) => {
      const at = (offset + speed * time) % path.length;
      return at < 0 ? at + path.length : at;
    }),
    speeds: vehicles.map(() => 0),
  };
}

function ahead(marks: readonly Mark[], at: number, loop: number): { mark: Mark; gap: number } | undefined {
  const first = marks[0];
  if (first === undefined) return undefined;
  const next = marks.find((mark) => mark.at >= at);
  return next === undefined ? { mark: first, gap: first.at + loop - at } : { mark: next, gap: next.at - at };
}

function within(dx: number, dz: number, reach: number): boolean {
  return Math.abs(dx) <= reach && Math.abs(dz) <= reach && Math.hypot(dx, dz) <= reach;
}

type Limit = { readonly otherIndex: number; readonly room: number; readonly soft: boolean };

type Sample = { readonly along: number; readonly x: number; readonly z: number; readonly heading: number };

function samplesAhead(path: Path, at: number, reach: number): Sample[] {
  const samples: Sample[] = [];
  for (let along = 0; along <= reach; along += TRAFFIC.sampleM) {
    const { position, heading } = sampleAt(path, at + along);
    samples.push({ along, x: position[0], z: position[2], heading });
  }
  return samples;
}

function meets(a: Sample, b: Sample): boolean {
  if (!within(a.x - b.x, a.z - b.z, TRAFFIC.crossM)) return false;
  const gap = Math.hypot(a.x - b.x, a.z - b.z);
  const oncoming = Math.cos(a.heading - b.heading) < TRAFFIC.oncoming;
  return gap < TRAFFIC.crossM && !(oncoming && gap > TRAFFIC.passM);
}

function firstMeeting(
  mine: readonly Sample[],
  theirs: readonly Sample[],
): readonly [number, number] | undefined {
  for (const own of mine) {
    const other = theirs.find((sample) => meets(own, sample));
    if (other !== undefined) return [own.along, other.along];
  }
  return undefined;
}

function bodyOf(vehicle: Vehicle, at: number): Sample[] {
  return [0, -vehicle.length / 2, vehicle.length / 2].map((along): Sample => {
    const { position, heading } = sampleAt(vehicle.path, at + along);
    return { along, x: position[0], z: position[2], heading };
  });
}

export function stepTraffic(
  vehicles: readonly Vehicle[],
  lights: readonly Signal[],
  traffic: Traffic,
  dt: number,
  busy: ReadonlySet<number>,
): Traffic {
  const time = traffic.time + dt;
  const bodies = vehicles.map((vehicle, index) => bodyOf(vehicle, traffic.travelled[index] as number));
  const near: Sample[][] = [];
  const nearOf = (index: number): Sample[] =>
    (near[index] ??= samplesAhead(
      (vehicles[index] as Vehicle).path,
      traffic.travelled[index] as number,
      TRAFFIC.lookM,
    ));
  const limitBy = (index: number, otherIndex: number): Limit | undefined => {
    const vehicle = vehicles[index] as Vehicle;
    const here = bodies[index]?.[0] as Sample;
    const there = bodies[otherIndex]?.[0] as Sample;
    if (otherIndex === index || !within(there.x - here.x, there.z - here.z, TRAFFIC.lookM)) return undefined;
    const mine = nearOf(index);
    const theirs = nearOf(otherIndex);
    let body = Infinity;
    let give = Infinity;
    const front =
      (there.x - here.x) * Math.sin(here.heading) + (there.z - here.z) * Math.cos(here.heading) > 0;
    const other = (vehicles[otherIndex] as Vehicle).length;
    for (const part of front ? (bodies[otherIndex] as Sample[]) : []) {
      const hit = mine.find((sample) => sample.along > 0 && meets(sample, part));
      if (hit !== undefined)
        body = Math.min(
          body,
          hit.along - vehicle.length / 2 - TRAFFIC.gapM - (other / 2 - Math.abs(part.along)),
        );
    }
    const meeting = firstMeeting(
      mine.filter(({ along }) => along <= TRAFFIC.conflictM),
      theirs.filter(({ along }) => along <= TRAFFIC.conflictM),
    );
    if (meeting !== undefined) {
      const [mineAt, theirsAt] = meeting;
      const ownTime = mineAt / Math.max(TRAFFIC.crawl, traffic.speeds[index] as number);
      const theirTime = theirsAt / Math.max(TRAFFIC.crawl, traffic.speeds[otherIndex] as number);
      if (theirTime < ownTime || (theirTime === ownTime && otherIndex < index))
        give = mineAt - vehicle.length / 2 - TRAFFIC.gapM;
    }
    const room = Math.min(body, give);
    return room === Infinity ? undefined : { otherIndex, room, soft: give < body };
  };
  const limits = vehicles.map((_, index) =>
    vehicles.flatMap((__, otherIndex) => limitBy(index, otherIndex) ?? []),
  );
  const tightest = limits.map((entries) => {
    let best: Limit | undefined;
    for (const entry of entries) if (entry.room < (best?.room ?? TRAFFIC.lockM)) best = entry;
    return best;
  });
  const binding = tightest.map((limit) => limit?.otherIndex ?? -1);
  const waitsOn = (start: number, index: number): boolean => {
    let next = binding[start] as number;
    for (let hops = 0; next >= 0 && hops < vehicles.length; hops += 1) {
      if (next === index) return true;
      next = binding[next] as number;
    }
    return false;
  };
  const released = (index: number): boolean => {
    if (!waitsOn(index, index)) return false;
    const ring = vehicles.flatMap((_, other) =>
      waitsOn(index, other) && waitsOn(other, index) ? [other] : [],
    );
    const soft = ring.filter((other) => tightest[other]?.soft === true);
    return Math.min(...(soft.length > 0 ? soft : ring)) === index;
  };
  const travelled: number[] = [];
  const speeds: number[] = [];
  vehicles.forEach((vehicle, index) => {
    const at = traffic.travelled[index] as number;
    const free = released(index);
    let room = Infinity;
    for (const { otherIndex, room: limit } of limits[index] as Limit[])
      if (!free || !waitsOn(otherIndex, index)) room = Math.min(room, limit);
    const light = ahead(vehicle.lights, at, vehicle.path.length);
    if (light !== undefined) {
      const signal = lights[light.mark.index] as Signal;
      const shown = lightAt(signal.offset, time);
      if (shown === "red" || (shown === "amber" && light.gap > TRAFFIC.amberM))
        room = Math.min(room, light.gap);
    }
    const zebra = ahead(vehicle.zebras, at, vehicle.path.length);
    if (zebra !== undefined && busy.has(zebra.mark.index)) room = Math.min(room, zebra.gap);
    const speed = traffic.speeds[index] as number;
    const target = Math.min(vehicle.speed, Math.sqrt(2 * TRAFFIC.brake * Math.max(0, room)));
    const next = target < speed ? target : Math.min(target, speed + TRAFFIC.accel * dt);
    travelled.push((at + Math.min(next * dt, Math.max(0, room))) % vehicle.path.length);
    speeds.push(next);
  });
  return { time, travelled, speeds };
}

export const SAME_TIME_S = 1e-6;

export function trafficAt(
  vehicles: readonly Vehicle[],
  lights: readonly Signal[],
  previous: Traffic | undefined,
  time: number,
  busyAt: (time: number) => ReadonlySet<number>,
  mostSteps = Infinity,
): Traffic {
  let traffic =
    previous === undefined || time < previous.time || time - previous.time > TRAFFIC.warmS
      ? startTraffic(vehicles, time - TRAFFIC.warmS)
      : previous;
  for (let step = 0; step < mostSteps && time - traffic.time > SAME_TIME_S; step += 1) {
    const dt = Math.min(TRAFFIC.stepS, time - traffic.time);
    traffic = stepTraffic(vehicles, lights, traffic, dt, busyAt(traffic.time + dt));
  }
  return traffic;
}

export type Zone = { readonly point: Vec2; readonly reach: number };

export function busyZones(zones: readonly Zone[], walkers: readonly Vec2[]): Set<number> {
  const busy = new Set<number>();
  zones.forEach(({ point, reach }, index) => {
    if (walkers.some(([x, z]) => within(x - point[0], z - point[1], reach))) busy.add(index);
  });
  return busy;
}
