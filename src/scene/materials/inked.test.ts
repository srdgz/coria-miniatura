import { BoxGeometry, Color, MeshStandardMaterial, MeshToonMaterial } from "three";
import { describe, expect, it } from "vitest";
import { inkStyle, lighting } from "../../theme/tokens.ts";
import { HATCHING_CACHE_KEY } from "./hatching.ts";
import { FULL_LIGHT, createInkedMaterial, createSceneMaterial, inkEdges } from "./inked.ts";

describe("createInkedMaterial", () => {
  it("makes a matte, hatched material that sits just behind its ink lines", () => {
    const material = createInkedMaterial({ color: "#F4EBD6", vertexColors: true });
    expect(material).toBeInstanceOf(MeshStandardMaterial);
    expect(material.color.equals(new Color("#F4EBD6"))).toBe(true);
    expect([material.vertexColors, material.roughness, material.metalness, material.polygonOffset]).toEqual([
      true,
      1,
      0,
      true,
    ]);
    expect(material.customProgramCacheKey()).toBe(HATCHING_CACHE_KEY);
  });

  it("measures light against what a face turned to the sun receives", () => {
    expect(FULL_LIGHT).toBeCloseTo((lighting.hemisphere + lighting.sun) / Math.PI, 10);
  });
});

describe("createSceneMaterial", () => {
  it("hatches at full quality and falls back to two flat tones without hatching", () => {
    expect(createSceneMaterial({ color: "#F4EBD6" }, "full").customProgramCacheKey()).toBe(
      HATCHING_CACHE_KEY,
    );
    const flat = createSceneMaterial({ color: "#F4EBD6", vertexColors: true }, "flat");
    expect(flat).toBeInstanceOf(MeshToonMaterial);
    expect([flat.vertexColors, flat.polygonOffset, flat.color.equals(new Color("#F4EBD6"))]).toEqual([
      true,
      true,
      true,
    ]);
    expect(createSceneMaterial({}, "flat").color.equals(new Color("#FFFFFF"))).toBe(true);
  });
});

describe("inkEdges", () => {
  it("draws the twelve edges of a box and none across its flat faces", () => {
    const edges = inkEdges(new BoxGeometry(1, 1, 1));
    expect(edges.getAttribute("position").count).toBe(24);
    expect(inkStyle.edgeThresholdDeg).toBeGreaterThan(0);
    expect(inkEdges(new BoxGeometry(1, 1, 1), 95).getAttribute("position").count).toBe(0);
  });
});
