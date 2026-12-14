import { describe, expect, it } from "vitest";
import type { Ring, Vec2 } from "../geo/polygon.ts";
import { GATE_TOWER, KEEP_HEIGHT_M, castleModel } from "./castle.ts";
import { BAYS, DOME, NAVE, TOWER, cathedralModel } from "./cathedral.ts";
import { CONVENT, SANTIAGO, cloisterHole, conventModel, santiagoModel } from "./churches.ts";
import {
  JAIL_HEIGHT_M,
  JAIL_ROOF_RISE_M,
  PAVING_LIFT_M,
  SAN_PEDRO_SQUARE,
  jailModel,
  sanPedroSquareModel,
} from "./civic.ts";
import { GATES, gateModel, gatesModel } from "./gates.ts";
import type { Site } from "./shapes.ts";

const square = (center: Vec2, half: number): Ring => [
  [center[0] - half, center[1] - half],
  [center[0] + half, center[1] - half],
  [center[0] + half, center[1] + half],
  [center[0] - half, center[1] + half],
];

const site = (footprint: Ring): Site => ({ ground: () => 200, footprint: () => footprint, line: () => [] });

describe("cathedralModel", () => {
  const model = cathedralModel(site(square([-60, 110], 20)));

  it("raises a buttressed nave with pinnacles on both sides", () => {
    expect(model.solids[0]?.eave).toBe(200 + NAVE.eave);
    expect(model.solids[0]?.roof).toHaveLength(2);
    const pinnacles = model.solids.filter(
      (solid) => solid.roof.length === 4 && solid.eave === 200 + NAVE.eave + 1,
    );
    expect(pinnacles).toHaveLength((BAYS + 1) * 2);
  });

  it("crowns the bell tower with a dome and a lantern above its open bell stage", () => {
    expect(model.profiles).toHaveLength(4);
    for (const side of model.profiles) expect(side.holes).toHaveLength(3);
    const lantern = model.solids.at(-1);
    expect(lantern?.eave).toBe(200 + DOME.lanternTop);
    expect(lantern?.roof).toHaveLength(8);
    expect(Math.max(...model.solids.map((solid) => solid.eave))).toBe(200 + DOME.lanternTop);
    expect(model.solids.some((solid) => solid.eave === 200 + TOWER.shaft)).toBe(true);
  });

  it("keeps two stork nests on the tower cornice", () => {
    expect(model.nests).toHaveLength(2);
    for (const nest of model.nests) expect(nest[1]).toBe(200 + TOWER.cornice);
  });
});

describe("castleModel", () => {
  const model = castleModel(site([]));

  it("builds the pentagonal keep with its battlements, corner turrets and the round gate tower", () => {
    const keep = model.solids[0];
    expect(keep?.outer).toHaveLength(5);
    expect(keep?.eave).toBe(200 + KEEP_HEIGHT_M);
    expect(model.solids.filter((solid) => solid.outer.length === 10)).toHaveLength(6);
    expect(
      model.solids.some((solid) => solid.outer.length === 16 && solid.eave === 200 + GATE_TOWER.height),
    ).toBe(true);
    expect(model.profiles).toEqual([]);
  });

  it("flies a flag over the keep and keeps nests on a turret and the gate tower", () => {
    expect(model.flags).toEqual([[expect.any(Number), 200 + KEEP_HEIGHT_M, expect.any(Number)]]);
    expect(model.nests.map((nest) => nest[1])).toContain(200 + GATE_TOWER.height);
    expect(model.nests).toHaveLength(2);
  });
});

describe("gates", () => {
  it("builds the four gates, with the towers each one has", () => {
    const model = gatesModel(site([]));
    expect(model.profiles).toHaveLength(GATES.length * 2);
    const tall = (id: string) => {
      const gate = GATES.find((candidate) => candidate.id === id);
      if (gate === undefined) throw new Error(id);
      return gateModel(site([]), gate).solids.filter(
        (solid) => solid.outer.length === 4 && solid.eave === 213,
      );
    };
    expect(tall("san-pedro")).toHaveLength(2);
    expect(tall("guia")).toHaveLength(1);
    expect(tall("rollo")).toHaveLength(0);
  });

  it("draws the dark arch on both faces of the gatehouse", () => {
    const gate = GATES[2];
    if (gate === undefined) throw new Error("no gate");
    const [front, back] = gateModel(site([]), gate).profiles;
    expect(front?.tone).toBe("opening");
    const gap = Math.hypot(
      (front?.origin[0] ?? 0) - (back?.origin[0] ?? 0),
      (front?.origin[1] ?? 0) - (back?.origin[1] ?? 0),
    );
    expect(gap).toBeCloseTo(gate.reach[0] + gate.reach[1] + 0.12, 6);
  });
});

describe("churches", () => {
  it("puts the bell tower of Santiago at the foot of its nave", () => {
    const model = santiagoModel(site(square([0, -52], 12)));
    expect(model.solids[0]?.eave).toBe(200 + SANTIAGO.nave);
    expect(model.profiles).toHaveLength(4);
    const cap = model.solids[2];
    expect(cap?.roof).toHaveLength(4);
    expect(cap?.bottom).toBe(200 + SANTIAGO.tower.bells);
    expect(model.nests).toEqual([[expect.any(Number), 200 + SANTIAGO.tower.bells + 0.6, expect.any(Number)]]);
  });

  it("opens the cloister of the convent and ranges wings around it", () => {
    const footprint = square(CONVENT.cloister.center, 30);
    const model = conventModel(site(footprint));
    expect(model.solids[0]?.holes).toEqual(cloisterHole(footprint));
    expect(model.solids[0]?.windows).toBe(true);
    expect(model.solids).toHaveLength(6);
    expect(model.profiles[0]?.holes).toHaveLength(2);
    for (const wing of model.solids.slice(1, 5)) expect(wing.roof).toHaveLength(2);
    expect(model.nests).toHaveLength(1);
  });

  it("leaves the cloister out when the footprint cannot hold it", () => {
    const model = conventModel(site(square([500, 500], 5)));
    expect(model.solids[0]?.holes).toEqual([]);
    expect(model.solids).toHaveLength(2);
  });
});

describe("civic places", () => {
  it("raises the royal jail as a windowed ashlar block with a flag on its roof", () => {
    const model = jailModel(site(square([25, -19], 10)));
    const [jail] = model.solids;
    expect(model.flags).toEqual([[25, 200 + JAIL_HEIGHT_M + JAIL_ROOF_RISE_M, -19]]);
    expect(jail?.eave).toBe(200 + JAIL_HEIGHT_M);
    expect(jail?.wall).toBe("ashlar");
    expect(jail?.windows).toBe(true);
  });

  it("paves the Plaza de San Pedro", () => {
    expect(sanPedroSquareModel().pavings).toEqual([
      { outer: SAN_PEDRO_SQUARE, lift: PAVING_LIFT_M, tone: "paving" },
    ]);
  });
});
