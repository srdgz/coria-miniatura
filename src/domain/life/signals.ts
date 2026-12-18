import type { Vec2 } from "../geo/polygon.ts";
import type { Network, Vec3 } from "./network.ts";
import type { Step } from "./route.ts";

export const SIGNAL_CYCLE = { period: 40, green: 18, amber: 3 } as const;
export const SIGNAL_REACH_M = 8;
export const WALK_PHASE_S = 21;
const PASSED_M = 1e-6;

export type Light = "green" | "amber" | "red";

export type Signal = {
  readonly link: number;
  readonly along: number;
  readonly position: Vec3;
  readonly heading: number;
  readonly offset: number;
};

export type Stop = { readonly at: number; readonly offset: number };

export function lightAt(offset: number, time: number): Light {
  const { period, green, amber } = SIGNAL_CYCLE;
  const cycle = (((time + offset) % period) + period) % period;
  if (cycle < green) return "green";
  return cycle < green + amber ? "amber" : "red";
}

export function waitAt(offset: number, time: number): number {
  const { period } = SIGNAL_CYCLE;
  if (lightAt(offset, time) === "green") return 0;
  const cycle = (((time + offset) % period) + period) % period;
  return period - cycle;
}

export type Place = Omit<Signal, "offset">;

export function placeOn(network: Network, point: Vec2): Place | undefined {
  let best = { gap: Infinity, link: -1, index: -1 };
  for (const [linkIndex, link] of network.links.entries())
    for (const [index, [x, , z]] of link.points.entries()) {
      const gap = Math.hypot(x - point[0], z - point[1]);
      if (gap <= SIGNAL_REACH_M && gap < best.gap) best = { gap, link: linkIndex, index };
    }
  if (best.link < 0) return undefined;
  const { link: linkIndex, index } = best;
  const link = network.links[linkIndex] as Network["links"][number];
  let along = 0;
  for (let step = 1; step <= index; step += 1) {
    const [x0, , z0] = link.points[step - 1] as Vec3;
    const [x1, , z1] = link.points[step] as Vec3;
    along += Math.hypot(x1 - x0, z1 - z0);
  }
  const before = link.points[Math.max(0, index - 1)] as Vec3;
  const after = link.points[Math.min(link.points.length - 1, index + 1)] as Vec3;
  const heading = Math.atan2(after[0] - before[0], after[2] - before[2]);
  return { link: linkIndex, along, position: link.points[index] as Vec3, heading };
}

export function placeSignals(network: Network, points: readonly Vec2[]): Signal[] {
  return points.flatMap((point): Signal[] => {
    const place = placeOn(network, point);
    if (place === undefined) return [];
    const crossways = Math.abs(Math.sin(place.heading)) > Math.abs(Math.cos(place.heading));
    return [{ ...place, offset: crossways ? SIGNAL_CYCLE.period / 2 : 0 }];
  });
}

export function entryStops(
  network: Network,
  steps: readonly Step[],
  offsets: ReadonlyMap<number, number>,
): Stop[] {
  const stops: Stop[] = [];
  let start = 0;
  for (const { link: linkIndex } of steps) {
    const link = network.links[linkIndex] as Network["links"][number];
    const offset = offsets.get(link.street);
    if (offset !== undefined) stops.push({ at: start, offset });
    start += link.length;
  }
  return stops;
}

type Progress = { readonly time: number; readonly travelled: number };

export function travelledAt(
  stops: readonly Stop[],
  loop: number,
  speed: number,
  start: Progress,
  time: number,
): { readonly travelled: number; readonly settled: Progress } {
  let { time: now, travelled } = start;
  const first = stops[0];
  if (first === undefined || loop <= 0)
    return { travelled: travelled + speed * (time - now), settled: start };
  for (;;) {
    const lap = Math.floor(travelled / loop);
    const within = travelled - lap * loop;
    const next = stops.find((stop) => stop.at > within + PASSED_M);
    const stop = next ?? first;
    const at = (next === undefined ? lap + 1 : lap) * loop + stop.at;
    const arrival = now + (at - travelled) / speed;
    if (arrival > time)
      return { travelled: travelled + speed * (time - now), settled: { time: now, travelled } };
    const leave = arrival + waitAt(stop.offset, arrival);
    if (leave > time) return { travelled: at, settled: { time: now, travelled } };
    now = leave;
    travelled = at;
  }
}
