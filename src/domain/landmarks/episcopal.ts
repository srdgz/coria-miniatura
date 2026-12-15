import { centroid, pointInRing, type Ring, type Vec2 } from "../geo/polygon.ts";
import {
  archOpening,
  axis,
  block,
  box,
  combine,
  frameAlong,
  place,
  type Frame,
  type LandmarkModel,
  type Profile,
  type Site,
  spot,
} from "./shapes.ts";

export const SEMINARY_BUILDING = 645335305;
export const EPISCOPAL_JAIL_BUILDING = 430389360;

export const SEMINARY = {
  front: { from: [48.44, 76.27] as Vec2, to: [75.05, 79.13] as Vec2 },
  eave: 11,
  cloister: { center: [70, 97] as Vec2, half: 6 },
  chapel: { from: 1, to: 11, depth: 18, eave: 12.5 },
  belfry: { width: 7, rise: 5, gable: 1.2, thickness: 0.9 },
  portal: { half: 1.7, height: 4.6, door: 1.1, spring: 2.6 },
  arms: { half: 0.9, from: 5.2, to: 7 },
} as const;

export const EPISCOPAL_JAIL = {
  front: { from: [61.89, 51.23] as Vec2, to: [84.03, 39.23] as Vec2 },
  eave: 8,
  portal: { at: 5, half: 1.6, height: 4, door: 1, spring: 2.2 },
  arms: { half: 0.8, from: 4.4, to: 6.1 },
} as const;

type Portal = {
  readonly half: number;
  readonly height: number;
  readonly door: number;
  readonly spring: number;
};

type Arms = { readonly half: number; readonly from: number; readonly to: number };

function slab(
  frame: Frame,
  at: number,
  outline: Ring,
  holes: Ring[],
  depth: number,
  tone: Profile["tone"],
): Profile {
  return {
    outline,
    holes,
    origin: place(frame, [at, -depth / 2]),
    direction: axis(frame),
    depth,
    tone,
  };
}

export function portalProfiles(
  frame: Frame,
  at: number,
  base: number,
  portal: Portal,
  arms: Arms,
): Profile[] {
  const door = archOpening(0, base, base + portal.spring, portal.door);
  return [
    slab(
      frame,
      at,
      [
        [-portal.half, base],
        [portal.half, base],
        [portal.half, base + portal.height],
        [-portal.half, base + portal.height],
      ],
      [door],
      0.35,
      "ashlar",
    ),
    slab(frame, at, door, [], 0.12, "opening"),
    slab(
      frame,
      at,
      [
        [-arms.half, base + arms.from],
        [arms.half, base + arms.from],
        [arms.half, base + arms.to],
        [-arms.half, base + arms.to],
      ],
      [],
      0.3,
      "ashlar",
    ),
  ];
}

export function seminaryCloister(footprint: Ring): Ring[] {
  const { center, half } = SEMINARY.cloister;
  const hole = box({ origin: center, angle: 0 }, -half, half, -half, half);
  return hole.every((corner) => pointInRing(corner, footprint)) ? [hole] : [];
}

export function seminaryModel(site: Site): LandmarkModel {
  const { ground } = site;
  const footprint = site.footprint(SEMINARY_BUILDING);
  const frame = frameAlong(SEMINARY.front.from, SEMINARY.front.to);
  const { chapel, belfry, portal, arms } = SEMINARY;
  const middle = (chapel.from + chapel.to) / 2;
  const reference = ground(...place(frame, [middle, 0]));
  const college = block(ground, reference, footprint, {
    to: SEMINARY.eave,
    roof: { kind: "hipped", pitch: 25, maxRise: 2.5 },
    wall: "plaster",
    top: "tile",
    holes: seminaryCloister(footprint),
    windows: true,
  });
  const nave = block(ground, reference, box(frame, chapel.from, chapel.to, 0, chapel.depth), {
    to: chapel.eave,
    roof: { kind: "gabled", pitch: 30, maxRise: 3 },
    wall: "plaster",
    top: "tile",
  });
  const half = belfry.width / 2;
  const base = reference + chapel.eave;
  const peak = base + belfry.rise;
  const spring = base + belfry.rise * 0.42;
  const gable: Profile = {
    outline: [
      [-half, base - 2],
      [half, base - 2],
      [half, peak - belfry.gable],
      [0, peak],
      [-half, peak - belfry.gable],
    ],
    holes: [
      archOpening(-half * 0.58, base + 0.7, spring - 0.4, half * 0.17),
      archOpening(0, base + 0.5, spring + 0.3, half * 0.24),
      archOpening(half * 0.58, base + 0.7, spring - 0.4, half * 0.17),
    ],
    origin: place(frame, [middle, belfry.thickness / 2]),
    direction: axis(frame),
    depth: belfry.thickness,
    tone: "plaster",
  };
  const pinnacles = [-1, 1].map((side) =>
    block(ground, reference, box(frame, middle + side * half - 0.35, middle + side * half + 0.35, 0.1, 0.8), {
      from: chapel.eave + belfry.rise - belfry.gable,
      to: chapel.eave + belfry.rise - belfry.gable + 0.4,
      roof: { kind: "spire", rise: 1.3 },
      wall: "ashlar",
    }),
  );
  return combine({
    solids: [college, nave, ...pinnacles],
    profiles: [gable, ...portalProfiles(frame, middle, reference, portal, arms)],
    nests: [spot(place(frame, [middle, belfry.thickness / 2]), peak + 0.2)],
  });
}

export function episcopalJailModel(site: Site): LandmarkModel {
  const { ground } = site;
  const footprint = site.footprint(EPISCOPAL_JAIL_BUILDING);
  const frame = frameAlong(EPISCOPAL_JAIL.front.from, EPISCOPAL_JAIL.front.to);
  const { portal, arms } = EPISCOPAL_JAIL;
  const reference = ground(...place(frame, [portal.at, 0]));
  return combine({
    solids: [
      block(ground, ground(...centroid(footprint)), footprint, {
        to: EPISCOPAL_JAIL.eave,
        roof: { kind: "hipped", pitch: 25, maxRise: 3 },
        wall: "plaster",
        top: "tile",
        windows: true,
      }),
    ],
    profiles: portalProfiles(frame, portal.at, reference, portal, arms),
  });
}
