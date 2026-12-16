import { describe, expect, it } from "vitest";
import { AA_GRAPHICS, AA_TEXT, contrastRatio } from "../domain/color/contrast.ts";
import {
  categoryPigments,
  cssVariables,
  graphicPairs,
  nightPigments,
  nightStyle,
  textPairs,
  uiColors,
} from "./tokens.ts";

describe("theme contrast", () => {
  it.each(textPairs)("$name meets WCAG AA for text", ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(graphicPairs)("$name meets WCAG AA for graphics", ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_GRAPHICS);
  });
});

describe("cssVariables", () => {
  it("exposes the day colours, pigments and fonts to the interface by default", () => {
    const variables = cssVariables();
    expect(variables["--color-background"]).toBe(uiColors.day.background);
    expect(variables["--color-ink"]).toBe(uiColors.day.ink);
    expect(variables["--pigment-religious"]).toBe(categoryPigments.religious);
    expect(variables["--font-mono"]).toContain("IBM Plex Mono");
  });

  it("switches every colour for the night", () => {
    const variables = cssVariables("night");
    expect(variables["--color-surface"]).toBe(uiColors.night.surface);
    expect(variables["--pigment-defensive"]).toBe(nightPigments.defensive);
  });
});

describe("floodlights", () => {
  it("always light the Catedral more than the castle", () => {
    const { cathedral, castle } = nightStyle.floodlit;
    expect(castle.strength).toBeGreaterThan(0);
    expect(cathedral.strength).toBeGreaterThan(castle.strength);
    expect(cathedral.spots).toBeGreaterThan(castle.spots);
  });
});
