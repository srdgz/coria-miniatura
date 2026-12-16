import { describe, expect, it } from "vitest";
import { FIESTA } from "./calendar.ts";
import { CAPAZO, capazoFlame, capazoRing } from "./capazo.ts";

describe("capazoFlame", () => {
  it("catches in a minute, burns high and dies down over the last ten minutes", () => {
    expect(capazoFlame(-1)).toBe(0);
    expect(capazoFlame(CAPAZO.catchS / 2)).toBeCloseTo(0.5);
    expect(capazoFlame(600)).toBe(1);
    expect(capazoFlame(FIESTA.capazo.burnS - CAPAZO.fadeS / 4)).toBeCloseTo(0.25);
    expect(capazoFlame(FIESTA.capazo.burnS)).toBe(0);
  });
});

describe("capazoRing", () => {
  it("rings the bonfire with people looking at it", () => {
    const ring = capazoRing([10, 20], 12, 9, 1);
    expect(ring).toHaveLength(12);
    for (const { at, heading } of ring) {
      const reach = Math.hypot(at[0] - 10, at[1] - 20);
      expect(reach).toBeGreaterThan(7.5);
      expect(reach).toBeLessThan(11);
      expect(Math.sin(heading) * reach).toBeCloseTo(10 - at[0]);
    }
    expect(capazoRing([10, 20], 12, 9, 1)).toEqual(ring);
  });
});
