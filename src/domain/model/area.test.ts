import { describe, expect, it } from "vitest";
import { MODEL_BBOX, ORIGIN, WALLED_BBOX, modelBase, projection } from "./area.ts";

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

  it("measures the base at about 770 m east to west and 800 m north to south", () => {
    const base = modelBase();
    expect(base.width).toBeGreaterThan(760);
    expect(base.width).toBeLessThan(780);
    expect(base.depth).toBeGreaterThan(795);
    expect(base.depth).toBeLessThan(805);
  });

  it("places the base centre near the origin", () => {
    const base = modelBase();
    const walls = projection.toLocal(ORIGIN);
    expect(Math.abs(base.centerX - walls.x)).toBeLessThan(60);
    expect(Math.abs(base.centerZ - walls.z)).toBeLessThan(60);
  });
});
