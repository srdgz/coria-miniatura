import type { Line, Vec2 } from "../geo/polygon.ts";
import type { StreetKind } from "./classify.ts";

export const LABELLED_KINDS: ReadonlySet<StreetKind> = new Set([
  "primary",
  "secondary",
  "residential",
  "living",
  "pedestrian",
]);

export type LabelOptions = {
  readonly maxBendDeg: number;
  readonly margin: number;
  readonly spacing: number;
};

export const LABEL_OPTIONS: LabelOptions = { maxBendDeg: 30, margin: 3, spacing: 40 };

export type LabelRun = { readonly name: string; readonly line: Vec2[] };

type NamedStreet = {
  readonly name?: string | undefined;
  readonly kind: StreetKind;
  readonly line: Line;
  readonly bridge?: true | undefined;
};

function bend(a: Vec2, b: Vec2, c: Vec2): number {
  const first = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const second = Math.atan2(c[1] - b[1], c[0] - b[0]);
  const turn = Math.abs(second - first) % (2 * Math.PI);
  return ((turn > Math.PI ? 2 * Math.PI - turn : turn) * 180) / Math.PI;
}

export function lengthOf(line: readonly Vec2[]): number {
  let total = 0;
  for (let index = 1; index < line.length; index += 1) {
    const [ax, az] = line[index - 1] as Vec2;
    const [bx, bz] = line[index] as Vec2;
    total += Math.hypot(bx - ax, bz - az);
  }
  return total;
}

export function straightRuns(line: Line, maxBendDeg: number): Vec2[][] {
  const runs: Vec2[][] = [];
  let current: Vec2[] = [line[0] as Vec2];
  for (let index = 1; index < line.length; index += 1) {
    const point = line[index] as Vec2;
    const previous = current.at(-2);
    if (previous !== undefined && bend(previous, current.at(-1) as Vec2, point) > maxBendDeg) {
      runs.push(current);
      current = [current.at(-1) as Vec2];
    }
    current.push(point);
  }
  runs.push(current);
  return runs.filter((run) => run.length > 1);
}

function pointAt(line: readonly Vec2[], target: number): { point: Vec2; index: number } {
  let walked = 0;
  for (let index = 1; index < line.length; index += 1) {
    const [ax, az] = line[index - 1] as Vec2;
    const [bx, bz] = line[index] as Vec2;
    const length = Math.hypot(bx - ax, bz - az);
    if (walked + length >= target && length > 0) {
      const t = (target - walked) / length;
      return { point: [ax + (bx - ax) * t, az + (bz - az) * t], index };
    }
    walked += length;
  }
  return { point: line.at(-1) as Vec2, index: line.length - 1 };
}

export function subLine(line: readonly Vec2[], from: number, to: number): Vec2[] {
  const start = pointAt(line, from);
  const end = pointAt(line, to);
  return [start.point, ...line.slice(start.index, end.index), end.point];
}

export function readable(line: Vec2[]): Vec2[] {
  const first = line[0] as Vec2;
  const last = line.at(-1) as Vec2;
  return last[0] >= first[0] ? line : [...line].reverse();
}

export function labelRuns(
  streets: readonly NamedStreet[],
  measure: (name: string) => number,
  options: LabelOptions = LABEL_OPTIONS,
): LabelRun[] {
  const best = new Map<string, Vec2[]>();
  for (const street of streets) {
    if (street.name === undefined || street.bridge === true || !LABELLED_KINDS.has(street.kind)) continue;
    for (const run of straightRuns(street.line, options.maxBendDeg)) {
      const current = best.get(street.name);
      if (current === undefined || lengthOf(run) > lengthOf(current)) best.set(street.name, run);
    }
  }
  const placed: LabelRun[] = [];
  const centres: Vec2[] = [];
  const ranked = [...best.entries()].sort(([, a], [, b]) => lengthOf(b) - lengthOf(a));
  for (const [name, run] of ranked) {
    const length = lengthOf(run);
    const text = measure(name);
    if (text + options.margin * 2 > length) continue;
    const start = (length - text) / 2;
    const line = readable(subLine(run, start, start + text));
    const centre = pointAt(line, text / 2).point;
    if (centres.some(([x, z]) => Math.hypot(x - centre[0], z - centre[1]) < options.spacing)) continue;
    centres.push(centre);
    placed.push({ name, line });
  }
  return placed;
}
