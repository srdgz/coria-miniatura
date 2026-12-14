import { pointInRing, type Ring, type Vec2 } from "../geo/polygon.ts";
import {
  archOpening,
  axis,
  belfry,
  block,
  box,
  combine,
  frameAlong,
  place,
  spot,
  type LandmarkModel,
  type Site,
} from "./shapes.ts";

export const SANTIAGO_BUILDING = 645338990;
export const CONVENT_BUILDING = 844171359;

export const SANTIAGO = {
  west: [-13.4, -48.15] as Vec2,
  east: [14.25, -60.05] as Vec2,
  nave: 12,
  tower: { inset: 3, half: 2.8, shaft: 16, bells: 20, spire: 3.5 },
} as const;

export function santiagoModel(site: Site): LandmarkModel {
  const { ground } = site;
  const axisFrame = frameAlong(SANTIAGO.west, SANTIAGO.east);
  const { tower } = SANTIAGO;
  const towerFrame = { origin: place(axisFrame, [tower.inset, 0]), angle: axisFrame.angle };
  const reference = ground(...towerFrame.origin);
  const nave = block(ground, reference, site.footprint(SANTIAGO_BUILDING), {
    to: SANTIAGO.nave,
    roof: { kind: "gabled", pitch: 30, maxRise: 5 },
    wall: "ashlar",
    top: "tile",
  });
  const shaft = block(ground, reference, box(towerFrame, -tower.half, tower.half, -tower.half, tower.half), {
    to: tower.shaft,
    wall: "ashlar",
  });
  const cap = block(
    ground,
    reference,
    box(towerFrame, -tower.half - 0.2, tower.half + 0.2, -tower.half - 0.2, tower.half + 0.2),
    { from: tower.bells, to: tower.bells + 0.6, roof: { kind: "spire", rise: tower.spire }, wall: "ashlar" },
  );
  const bells = belfry({
    frame: towerFrame,
    reference,
    half: tower.half,
    from: tower.shaft,
    to: tower.bells,
    openings: 2,
    thickness: 0.8,
    tone: "ashlar",
  });
  const corner = tower.half - 0.6;
  const nests = [spot(place(towerFrame, [corner, -corner]), reference + tower.bells + 0.6)];
  return combine({ solids: [nave, shaft, cap], profiles: bells, nests });
}

export const CONVENT = {
  cloister: { center: [42, -48] as Vec2, half: [4.5, 4] as Vec2, wing: 6, eave: 9 },
  church: { from: [88.1, -55.3] as Vec2, to: [62.4, -43.3] as Vec2, width: 10, eave: 13 },
  belfry: { width: 6, rise: 6, gable: 1.6, thickness: 1 },
} as const;

export function cloisterHole(footprint: Ring): Ring[] {
  const { center, half } = CONVENT.cloister;
  const hole = box({ origin: center, angle: 0 }, -half[0], half[0], -half[1], half[1]);
  return hole.every((corner) => pointInRing(corner, footprint)) ? [hole] : [];
}

export function cloisterWings(): Ring[] {
  const { center, half, wing } = CONVENT.cloister;
  const frame = { origin: center, angle: 0 };
  const [x, z] = half;
  return [
    box(frame, -x - wing, x + wing, -z - wing, -z),
    box(frame, -x - wing, x + wing, z, z + wing),
    box(frame, -x - wing, -x, -z, z),
    box(frame, x, x + wing, -z, z),
  ];
}

export function conventModel(site: Site): LandmarkModel {
  const { ground } = site;
  const footprint = site.footprint(CONVENT_BUILDING);
  const { church, belfry: gable } = CONVENT;
  const frame = frameAlong(church.from, church.to);
  const length = Math.hypot(church.to[0] - church.from[0], church.to[1] - church.from[1]);
  const reference = ground(...place(frame, [length / 2, church.width / 2]));
  const holes = cloisterHole(footprint);
  const cloister = block(ground, reference, footprint, {
    to: CONVENT.cloister.eave - 1.5,
    roof: { kind: "hipped", pitch: 25, maxRise: 1 },
    wall: "plaster",
    top: "tile",
    holes,
    windows: true,
  });
  const wings = (holes.length === 0 ? [] : cloisterWings()).map((ring) =>
    block(ground, reference, ring, {
      to: CONVENT.cloister.eave,
      roof: { kind: "gabled", pitch: 28, maxRise: 3 },
      wall: "plaster",
      top: "tile",
    }),
  );
  const nave = block(ground, reference, box(frame, 0, length, 0, church.width), {
    to: church.eave,
    roof: { kind: "gabled", pitch: 32, maxRise: 5 },
    wall: "ashlar",
    top: "tile",
  });
  const half = gable.width / 2;
  const base = reference + church.eave;
  const peak = base + gable.rise;
  const spring = base + gable.rise * 0.45;
  return combine({
    nests: [spot(place(frame, [length - gable.thickness / 2, church.width / 2]), peak)],
    solids: [cloister, ...wings, nave],
    profiles: [
      {
        outline: [
          [-half, base - 2],
          [half, base - 2],
          [half, peak - gable.gable],
          [0, peak],
          [-half, peak - gable.gable],
        ],
        holes: [-1, 1].map((side) => archOpening(side * half * 0.45, base + 0.6, spring, half * 0.25)),
        origin: place(frame, [length - gable.thickness / 2, church.width / 2]),
        direction: axis(frame, true),
        depth: gable.thickness,
        tone: "ashlar",
      },
    ],
  });
}
