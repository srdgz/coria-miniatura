import { describe, expect, it } from "vitest";
import { AA_GRAPHICS, AA_TEXT, contrastRatio } from "../domain/color/contrast.ts";
import { cssVariables, graphicPairs, palette, textPairs } from "./tokens.ts";

describe("theme contrast", () => {
  it.each(textPairs)("$name meets AA for text", ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(graphicPairs)("$name meets AA for graphics", ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA_GRAPHICS);
  });
});

describe("cssVariables", () => {
  it("exposes the palette to the interface", () => {
    expect(cssVariables()["--color-paper"]).toBe(palette.paper);
    expect(cssVariables()["--color-ink"]).toBe(palette.ink);
  });
});
