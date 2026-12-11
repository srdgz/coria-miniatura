import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import {
  ABUTMENT_M,
  ARCHES_END_M,
  BRIDGE_STREET,
  CROWN_CLEARANCE_M,
  PARAPET_M,
  PIERS_M,
  bridgeModel,
  bridgeProfile,
  openings,
  sectionOutline,
} from "./bridge.ts";
import { FOOTING_M, type Site } from "./shapes.ts";

const line: Vec2[] = [
  [0, 0],
  [0, 90],
  [0, 200],
];

const valley = (_x: number, z: number) => (z < 10 ? 112 - z : z > 180 ? 102 : 100);

const site: Site = {
  ground: valley,
  footprint: () => [],
  line: (id) => {
    if (id !== BRIDGE_STREET) throw new Error("unexpected street");
    return line;
  },
};

describe("openings", () => {
  it("opens six arches between the abutments and the five piers", () => {
    const arches = openings();
    expect(arches).toHaveLength(PIERS_M.length + 1);
    expect(arches[0]?.from).toBe(ABUTMENT_M);
    expect(arches.at(-1)?.to).toBe(ARCHES_END_M - ABUTMENT_M);
    for (const { from, to } of arches) expect(to).toBeGreaterThan(from);
  });
});

describe("bridgeProfile", () => {
  const profile = bridgeProfile(line, valley);

  it("keeps the deck level over the arches and then ramps down to the far bank", () => {
    expect(profile.deck(0)).toBe(112);
    expect(profile.deck(ARCHES_END_M)).toBe(112);
    expect(profile.deck(200)).toBe(102);
    expect(profile.deck(161.25)).toBeCloseTo(107, 9);
  });

  it("springs the arches over the field and leaves room under the deck for the crown", () => {
    const widest = Math.max(...openings().map(({ from, to }) => (to - from) / 2));
    expect(profile.spring).toBeLessThanOrEqual(112 - CROWN_CLEARANCE_M - widest + 1e-9);
    const [arch] = openings().slice(2);
    const middle = ((arch?.from ?? 0) + (arch?.to ?? 0)) / 2;
    expect(profile.underside(middle)).toBeCloseTo(
      profile.spring + ((arch?.to ?? 0) - (arch?.from ?? 0)) / 2,
      9,
    );
    expect(profile.underside(PIERS_M[2])).toBe(100 - FOOTING_M);
  });
});

describe("sectionOutline", () => {
  const profile = bridgeProfile(line, valley);

  it("drops vertical jambs at the arch edges and closes along the parapet", () => {
    const outline = sectionOutline(profile, 0, 90);
    const edge = openings()[1]?.from ?? 0;
    const jamb = outline.filter(([along]) => along === edge);
    expect(jamb).toHaveLength(2);
    expect(outline.at(-1)).toEqual([0, 112 + PARAPET_M]);
    expect(outline.at(-2)).toEqual([90, 112 + PARAPET_M]);
  });

  it("bends the parapet where the ramp begins", () => {
    const outline = sectionOutline(profile, 90, 200);
    expect(outline.slice(-3)).toEqual([
      [110, 102 + PARAPET_M],
      [ARCHES_END_M - 90, 112 + PARAPET_M],
      [0, 112 + PARAPET_M],
    ]);
  });
});

describe("bridgeModel", () => {
  it("extrudes one section per stretch of the street and two cutwaters per pier", () => {
    const model = bridgeModel(site);
    expect(model.profiles).toHaveLength(2);
    expect(model.profiles[1]?.origin).toEqual([0, 90]);
    expect(model.profiles[1]?.direction).toEqual([0, 1]);
    expect(model.solids).toHaveLength(PIERS_M.length * 2);
    expect(model.pavings).toEqual([]);
  });
});
