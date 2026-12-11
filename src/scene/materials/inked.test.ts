import { BoxGeometry, Color, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { inkStyle, lighting } from "../../theme/tokens.ts";
import { HATCHING_CACHE_KEY } from "./hatching.ts";
import { FULL_LIGHT, createInkedMaterial, inkEdges } from "./inked.ts";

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

describe("inkEdges", () => {
  it("draws the twelve edges of a box and none across its flat faces", () => {
    const edges = inkEdges(new BoxGeometry(1, 1, 1));
    expect(edges.getAttribute("position").count).toBe(24);
    expect(inkStyle.edgeThresholdDeg).toBeGreaterThan(0);
    expect(inkEdges(new BoxGeometry(1, 1, 1), 95).getAttribute("position").count).toBe(0);
  });
});
