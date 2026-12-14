import { centroid, type Ring, type Vec2 } from "../geo/polygon.ts";
import { battlements, block, combine, regular, spot, type LandmarkModel, type Site } from "./shapes.ts";

export const CASTLE_BUILDING = 1025176079;

export const KEEP: Ring = [
  [-18, -166.5],
  [-12, -169],
  [-7, -164.5],
  [-8.5, -158.5],
  [-16.5, -159],
];

export const KEEP_HEIGHT_M = 24;
export const TURRET = { radius: 1.3, from: 17, to: 25.5 } as const;
export const GATE_TOWER = { center: [-15, -154] as Vec2, radius: 3.4, height: 11 } as const;

export function castleModel(site: Site): LandmarkModel {
  const { ground } = site;
  const reference = ground(...centroid(KEEP));
  const keep = block(ground, reference, KEEP, { to: KEEP_HEIGHT_M, wall: "ashlar", top: "stone" });
  const turrets = ([KEEP[1], KEEP[2], KEEP[4]] as Vec2[]).flatMap((corner) => {
    const ring = regular(corner, TURRET.radius, 10);
    return [
      block(ground, reference, ring, { from: TURRET.from, to: TURRET.to, wall: "ashlar", top: "stone" }),
      block(ground, reference, regular(corner, TURRET.radius * 0.7, 10), {
        from: TURRET.from - 1.5,
        to: TURRET.from,
        roof: { kind: "flat" },
        wall: "ashlar",
      }),
    ];
  });
  const gateRing = regular(GATE_TOWER.center, GATE_TOWER.radius, 16);
  const gate = block(ground, reference, gateRing, { to: GATE_TOWER.height, wall: "ashlar", top: "stone" });

  return combine({
    nests: [
      spot(KEEP[2] as Vec2, reference + TURRET.to),
      spot(GATE_TOWER.center, reference + GATE_TOWER.height),
    ],
    flags: [spot(centroid(KEEP), reference + KEEP_HEIGHT_M)],
    solids: [
      keep,
      ...battlements(ground, reference, KEEP, KEEP_HEIGHT_M, "ashlar"),
      ...turrets,
      gate,
      ...battlements(ground, reference, gateRing, GATE_TOWER.height, "ashlar"),
    ],
  });
}
