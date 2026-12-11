import { describe, expect, it } from "vitest";
import { bounds, pointInRing } from "../geo/polygon.ts";
import { SHEET_DECKLE_M, SHEET_MARGIN_M, sheetOutline } from "./sheet.ts";

const rect = { minX: -100, maxX: 100, minZ: -200, maxZ: 300 };

describe("sheetOutline", () => {
  it("surrounds the model with a margin and a ragged edge that stays close to it", () => {
    const outline = sheetOutline(rect);
    const box = bounds(outline);
    expect(box.minX).toBeGreaterThanOrEqual(rect.minX - SHEET_MARGIN_M - SHEET_DECKLE_M / 2);
    expect(box.maxZ).toBeLessThanOrEqual(rect.maxZ + SHEET_MARGIN_M + SHEET_DECKLE_M / 2);
    for (const corner of [
      [rect.minX, rect.minZ],
      [rect.maxX, rect.maxZ],
    ] as const) {
      expect(pointInRing(corner, outline)).toBe(true);
    }
    const offsets = outline
      .filter(([, z]) => Math.abs(z - (rect.minZ - SHEET_MARGIN_M)) < 2)
      .map(([, z]) => z);
    expect(new Set(offsets).size).toBeGreaterThan(5);
  });

  it("is the same every time and keeps at least one point per side", () => {
    expect(sheetOutline(rect)).toEqual(sheetOutline(rect));
    expect(sheetOutline({ minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, 0, 100)).toHaveLength(4);
  });
});
