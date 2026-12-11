import { describe, expect, it } from "vitest";
import { bounds, pointInRing } from "../geo/polygon.ts";
import { SHEET_DECKLE_M, SHEET_MARGINS, marginStrip, sheetBounds, sheetOutline } from "./sheet.ts";

const rect = { minX: -100, maxX: 100, minZ: -200, maxZ: 300 };
const even = { north: 20, east: 20, south: 20, west: 20 };

describe("sheetOutline", () => {
  it("surrounds the model with its margins and a ragged edge that stays close to them", () => {
    const outline = sheetOutline(rect);
    const box = bounds(outline);
    const sheet = sheetBounds(rect);
    expect(box.minX).toBeGreaterThanOrEqual(sheet.minX - SHEET_DECKLE_M / 2);
    expect(box.maxZ).toBeLessThanOrEqual(sheet.maxZ + SHEET_DECKLE_M / 2);
    expect(sheet.maxZ - rect.maxZ).toBe(SHEET_MARGINS.south);
    for (const corner of [
      [rect.minX, rect.minZ],
      [rect.maxX, rect.maxZ],
    ] as const) {
      expect(pointInRing(corner, outline)).toBe(true);
    }
    const north = outline.filter(([, z]) => Math.abs(z - sheet.minZ) < 2).map(([, z]) => z);
    expect(new Set(north).size).toBeGreaterThan(5);
  });

  it("is the same every time and keeps at least one point per side", () => {
    expect(sheetOutline(rect)).toEqual(sheetOutline(rect));
    expect(sheetOutline({ minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, even, 100)).toHaveLength(4);
  });
});

describe("marginStrip", () => {
  it("keeps the strip for the map furniture between the model and the south edge of the sheet", () => {
    expect(marginStrip(rect, even, 5)).toEqual({ minX: -115, maxX: 115, minZ: 305, maxZ: 315 });
  });
});
