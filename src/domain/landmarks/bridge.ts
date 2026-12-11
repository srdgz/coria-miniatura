import { distance, lineLength, type Line, type Vec2 } from "../geo/polygon.ts";
import {
  FOOTING_M,
  block,
  combine,
  pointAlong,
  type Ground,
  type LandmarkModel,
  type Profile,
  type Site,
  type Solid,
} from "./shapes.ts";

export const BRIDGE_STREET = 84764902;

export const PIERS_M = [14.5, 36.1, 57.7, 79.3, 100.9] as const;
export const ARCHES_END_M = 122.5;
export const ABUTMENT_M = 1.5;
export const PIER_M = 4.6;
export const BRIDGE_WIDTH_M = 5.6;
export const PARAPET_M = 1;
export const CROWN_CLEARANCE_M = 1.5;
export const SPRING_RISE_M = 1;
export const CUTWATER = { reach: 3, rise: 4, cap: 1.6 } as const;
export const SAMPLE_M = 0.5;
const EPSILON = 1e-6;

export type Opening = { readonly from: number; readonly to: number };

export function openings(): Opening[] {
  const stops = [0, ...PIERS_M, ARCHES_END_M];
  return stops.slice(1).map((to, index) => {
    const from = stops[index] as number;
    return {
      from: from + (index === 0 ? ABUTMENT_M : PIER_M / 2),
      to: to - (to === ARCHES_END_M ? ABUTMENT_M : PIER_M / 2),
    };
  });
}

export type BridgeProfile = {
  readonly deck: (along: number) => number;
  readonly spring: number;
  readonly underside: (along: number) => number;
};

export function bridgeProfile(line: Line, ground: Ground): BridgeProfile {
  const at = (along: number) => ground(...pointAlong(line, along).point);
  const total = lineLength(line);
  const level = at(0);
  const end = at(total);
  const deck = (along: number) =>
    along <= ARCHES_END_M ? level : level + ((end - level) * (along - ARCHES_END_M)) / (total - ARCHES_END_M);
  let field = Infinity;
  for (let along = 0; along <= ARCHES_END_M; along += SAMPLE_M) field = Math.min(field, at(along));
  const widest = Math.max(...openings().map(({ from, to }) => (to - from) / 2));
  const spring = Math.min(field + SPRING_RISE_M, level - CROWN_CLEARANCE_M - widest);
  const arches = openings();
  const underside = (along: number) => {
    const arch = arches.find(({ from, to }) => along > from && along < to);
    if (arch === undefined) return at(along) - FOOTING_M;
    const half = (arch.to - arch.from) / 2;
    const offset = along - (arch.from + arch.to) / 2;
    return spring + Math.sqrt(Math.max(0, half * half - offset * offset));
  };
  return { deck, spring, underside };
}

export function sectionOutline(profile: BridgeProfile, start: number, end: number): Vec2[] {
  const marks = new Set([start, end]);
  for (const { from, to } of openings())
    for (const edge of [from, to]) if (edge > start && edge < end) marks.add(edge);
  for (let along = Math.ceil(start / SAMPLE_M) * SAMPLE_M; along < end; along += SAMPLE_M) marks.add(along);
  const stops = [...marks].sort((left, right) => left - right);
  const edges = new Set(openings().flatMap(({ from, to }) => [from, to]));
  const bottom: Vec2[] = [];
  for (const along of stops) {
    if (edges.has(along))
      bottom.push(
        [along - start, profile.underside(along - EPSILON)],
        [along - start, profile.underside(along + EPSILON)],
      );
    else bottom.push([along - start, profile.underside(along)]);
  }
  const bend = ARCHES_END_M > start && ARCHES_END_M < end ? [ARCHES_END_M] : [];
  const top = [end, ...bend, start].map((along): Vec2 => [along - start, profile.deck(along) + PARAPET_M]);
  return [...bottom, ...top];
}

export function bridgeModel(site: Site): LandmarkModel {
  const line = site.line(BRIDGE_STREET);
  const profile = bridgeProfile(line, site.ground);
  const sections: Profile[] = [];
  let walked = 0;
  for (let index = 1; index < line.length; index += 1) {
    const from = line[index - 1] as Vec2;
    const to = line[index] as Vec2;
    const length = distance(from, to);
    sections.push({
      outline: sectionOutline(profile, walked, walked + length),
      holes: [],
      origin: from,
      direction: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
      depth: BRIDGE_WIDTH_M,
      tone: "ashlar",
    });
    walked += length;
  }

  const cutwaters: Solid[] = PIERS_M.flatMap((along) => {
    const { point, direction } = pointAlong(line, along);
    const across: Vec2 = [-direction[1], direction[0]];
    return [1, -1].map((side) => {
      const reach = BRIDGE_WIDTH_M / 2;
      const corner = (u: number, v: number): Vec2 => [
        point[0] + direction[0] * u + across[0] * v * side,
        point[1] + direction[1] * u + across[1] * v * side,
      ];
      return block(
        site.ground,
        profile.spring,
        [
          corner(-PIER_M / 2, reach - 0.1),
          corner(PIER_M / 2, reach - 0.1),
          corner(0, reach + CUTWATER.reach),
        ],
        { to: CUTWATER.rise, roof: { kind: "spire", rise: CUTWATER.cap }, wall: "ashlar" },
      );
    });
  });

  return combine({ profiles: sections, solids: cutwaters });
}
