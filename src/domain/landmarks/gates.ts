import type { Vec2 } from "../geo/polygon.ts";
import {
  archOpening,
  axis,
  battlements,
  block,
  box,
  combine,
  place,
  type Frame,
  type LandmarkModel,
  type Profile,
  type Site,
  type Solid,
} from "./shapes.ts";

export type GateId = "guia" | "san-pedro" | "rollo" | "carmen";

export type Gate = {
  readonly id: GateId;
  readonly at: Vec2;
  readonly wallDeg: number;
  readonly towers: readonly (-1 | 1)[];
  readonly reach: readonly [number, number];
};

export const GATES: readonly Gate[] = [
  { id: "guia", at: [-93.4, -22.1], wallDeg: 115, towers: [1], reach: [2.6, 8] },
  { id: "san-pedro", at: [133, -83], wallDeg: 32, towers: [-1, 1], reach: [3.6, 2.6] },
  { id: "rollo", at: [-35, -136], wallDeg: 125, towers: [], reach: [3.4, 2.6] },
  { id: "carmen", at: [160, 86], wallDeg: 107, towers: [], reach: [2.6, 4] },
];

export const GATEHOUSE = { half: 4.5, height: 10.5 } as const;
export const GATE_TOWER = { size: 4.5, overhang: 0.4, height: 13 } as const;
export const ARCH = { half: 1.7, spring: 3.6 } as const;
const OPENING_DEPTH_M = 0.12;

export function gateModel(site: Site, gate: Gate): LandmarkModel {
  const { ground } = site;
  const frame: Frame = { origin: gate.at, angle: (gate.wallDeg * Math.PI) / 180 };
  const reference = ground(...gate.at);
  const { half, height } = GATEHOUSE;
  const [back, front] = gate.reach;
  const house = box(frame, -half, half, -back, front);
  const solids: Solid[] = [
    block(ground, reference, house, { to: height, wall: "ashlar", top: "stone" }),
    ...battlements(ground, reference, house, height, "ashlar"),
  ];
  for (const side of gate.towers) {
    const inner = side * half;
    const outer = side * (half + GATE_TOWER.size);
    const tower = box(
      frame,
      Math.min(inner, outer),
      Math.max(inner, outer),
      -back - GATE_TOWER.overhang,
      front + GATE_TOWER.overhang,
    );
    solids.push(
      block(ground, reference, tower, { to: GATE_TOWER.height, wall: "ashlar", top: "stone" }),
      ...battlements(ground, reference, tower, GATE_TOWER.height, "ashlar"),
    );
  }
  const openings: Profile[] = [-1, 1].map((face) => ({
    outline: archOpening(0, reference - 0.5, reference + ARCH.spring, ARCH.half),
    holes: [],
    origin: place(frame, [0, face * ((face < 0 ? back : front) + OPENING_DEPTH_M / 2)]),
    direction: axis(frame),
    depth: OPENING_DEPTH_M,
    tone: "opening",
  }));
  return combine({ solids, profiles: openings });
}

export function gatesModel(site: Site): LandmarkModel {
  return combine(...GATES.map((gate) => gateModel(site, gate)));
}
