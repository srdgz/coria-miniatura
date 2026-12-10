import { describe, expect, it } from "vitest";
import { contrastRatio, relativeLuminance } from "./contrast.ts";

describe("relativeLuminance", () => {
  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBe(1);
  });

  it("uses the linear segment for very dark channels", () => {
    expect(relativeLuminance("#010101")).toBeCloseTo(1 / 255 / 12.92, 10);
  });

  it("rejects anything that is not a six digit hex colour", () => {
    expect(() => relativeLuminance("#FFF")).toThrow("Invalid colour: #FFF");
    expect(() => relativeLuminance("tomato")).toThrow();
  });
});

describe("contrastRatio", () => {
  it("is 21 between black and white in either order", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#FFFFFF", "#000000")).toBe(21);
  });

  it("is 1 for the same colour", () => {
    expect(contrastRatio("#A23E2B", "#A23E2B")).toBe(1);
  });

  it("matches the published value for mid grey on white", () => {
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });
});
