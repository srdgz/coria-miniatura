import type { Vec2 } from "../geo/polygon.ts";
import {
  belfry,
  block,
  box,
  combine,
  frameAlong,
  place,
  regular,
  spot,
  type LandmarkModel,
  type Site,
  type Solid,
} from "./shapes.ts";

export const CATHEDRAL_BUILDING = 50546484;

const SOUTH_EAST: Vec2 = [-22.6, 115.9];
const SOUTH_WEST: Vec2 = [-72.4, 138.9];

export const NAVE = { length: 58, width: 17, eave: 17, pitch: 32 } as const;
export const BAYS = 5;
export const TOWER = { along: 18.5, across: 22, half: 5, shaft: 24, bells: 31, cornice: 32 } as const;
export const DOME = { radius: 4, drum: 34, rise: 3, lantern: 1, lanternTop: 38, spire: 2 } as const;

export function cathedralModel(site: Site): LandmarkModel {
  const { ground } = site;
  const frame = frameAlong(SOUTH_EAST, SOUTH_WEST);
  const reference = ground(...place(frame, [NAVE.length / 2, NAVE.width / 2]));

  const nave = block(ground, reference, box(frame, 0, NAVE.length, 0, NAVE.width), {
    to: NAVE.eave,
    roof: { kind: "gabled", pitch: NAVE.pitch, maxRise: 8 },
    wall: "ashlar",
    top: "tile",
  });
  const annex = block(ground, reference, site.footprint(CATHEDRAL_BUILDING), {
    to: 9,
    roof: { kind: "hipped", pitch: 25, maxRise: 2 },
    wall: "ashlar",
    top: "tile",
  });

  const buttresses: Solid[] = [];
  for (let bay = 0; bay <= BAYS; bay += 1) {
    const along = 0.9 + (bay * (NAVE.length - 1.8)) / BAYS;
    for (const [inner, outer] of [
      [0, -2.4],
      [NAVE.width, NAVE.width + 2.4],
    ] as const) {
      buttresses.push(
        block(ground, reference, box(frame, along - 0.9, along + 0.9, inner, outer), {
          to: NAVE.eave - 2,
          wall: "ashlar",
        }),
      );
      const middle = (inner + outer) / 2;
      buttresses.push(
        block(ground, reference, box(frame, along - 0.5, along + 0.5, middle - 0.5, middle + 0.5), {
          from: NAVE.eave - 2.2,
          to: NAVE.eave + 1,
          roof: { kind: "spire", rise: 3.5 },
          wall: "ashlar",
        }),
      );
    }
  }

  const { along, across, half } = TOWER;
  const towerFrame = { origin: place(frame, [along, across]), angle: frame.angle };
  const center = towerFrame.origin;
  const tower = [
    block(ground, reference, box(towerFrame, -half, half, -half, half), { to: TOWER.shaft, wall: "ashlar" }),
    block(ground, reference, box(towerFrame, -half - 0.3, half + 0.3, -half - 0.3, half + 0.3), {
      from: TOWER.bells,
      to: TOWER.cornice,
      wall: "ashlar",
    }),
    block(ground, reference, regular(center, DOME.radius, 8, Math.PI / 8 + frame.angle), {
      from: TOWER.cornice,
      to: DOME.drum,
      roof: { kind: "spire", rise: DOME.rise },
      wall: "ashlar",
      top: "stone",
    }),
    block(ground, reference, regular(center, DOME.lantern, 8, Math.PI / 8 + frame.angle), {
      from: DOME.drum + DOME.rise - 1.2,
      to: DOME.lanternTop,
      roof: { kind: "spire", rise: DOME.spire },
      wall: "ashlar",
      top: "stone",
    }),
  ];
  const bells = belfry({
    frame: towerFrame,
    reference,
    half,
    from: TOWER.shaft,
    to: TOWER.bells,
    openings: 3,
    thickness: 1.2,
    tone: "ashlar",
  });

  const corner = half - 0.9;
  const nests = [
    spot(place(towerFrame, [corner, corner]), reference + TOWER.cornice),
    spot(place(towerFrame, [-corner, -corner]), reference + TOWER.cornice),
  ];
  return combine({ solids: [nave, annex, ...buttresses, ...tower], profiles: bells, nests });
}
