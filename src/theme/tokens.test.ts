import { describe, expect, it } from "vitest";
import { AA_GRAPHICS, AA_TEXT, contrastRatio } from "../domain/color/contrast.ts";
import { zoneFade } from "../domain/sound/mix.ts";
import {
  categoryPigments,
  cssVariables,
  graphicPairs,
  nightPigments,
  nightStyle,
  textPairs,
  uiColors,
  soundStyle,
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

describe("river", () => {
  const { zone } = soundStyle.river;

  it("plays at its whole low level on the riverside edge and at half of it from the Puente Medieval's page", () => {
    expect(zoneFade(40, zone)).toBe(1);
    expect(zoneFade(158, zone)).toBeCloseTo(0.5);
  });

  it("is silent from the overview and from the other places", () => {
    expect(zoneFade(329, zone)).toBe(0);
    expect(zoneFade(300, zone)).toBe(0);
  });
});
