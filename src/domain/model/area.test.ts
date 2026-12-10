import { describe, expect, it } from "vitest";
import {
  ALAGON_SOUTH_BANK_LAT,
  MODEL_BBOX,
  ORIGIN,
  WALLED_BBOX,
  groundDatum,
  modelBase,
  projection,
} from "./area.ts";

describe("model area", () => {
  it("centres the origin on the walled precinct", () => {
    expect(ORIGIN.lat).toBeCloseTo(39.983, 6);
    expect(ORIGIN.lon).toBeCloseTo(-6.5364, 6);
  });

  it("keeps the walls inside the model", () => {
    expect(MODEL_BBOX.south).toBeLessThan(WALLED_BBOX.south);
    expect(MODEL_BBOX.north).toBeGreaterThan(WALLED_BBOX.north);
    expect(MODEL_BBOX.west).toBeLessThan(WALLED_BBOX.west);
    expect(MODEL_BBOX.east).toBeGreaterThan(WALLED_BBOX.east);
  });

  it("measures the base at about 770 m east to west and 1110 m north to south", () => {
    const base = modelBase();
    expect(base.width).toBeGreaterThan(760);
    expect(base.width).toBeLessThan(780);
    expect(base.depth).toBeGreaterThan(1100);
    expect(base.depth).toBeLessThan(1120);
  });

  it("reaches past the far bank of the Alagón to the south", () => {
    expect(MODEL_BBOX.south).toBeLessThan(ALAGON_SOUTH_BANK_LAT);
  });

  it("keeps the walls in the northern half of the base, with the river below them", () => {
    const base = modelBase();
    const walls = projection.toLocal(ORIGIN);
    expect(walls.z).toBeLessThan(base.centerZ);
    expect(Math.abs(base.centerX - walls.x)).toBeLessThan(60);
  });
});

describe("groundDatum", () => {
  it("sits a couple of metres below the lowest ground, on a whole metre", () => {
    expect(groundDatum(218.1)).toBe(216);
    expect(groundDatum(222)).toBe(220);
  });
});
