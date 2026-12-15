import { Color, MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms } from "three";
import { describe, expect, it } from "vitest";
import {
  HATCHING_CACHE_KEY,
  NO_FLOODLIGHT,
  aimFloodlight,
  applyHatching,
  createFloodlight,
  cloudUniform,
  nightUniform,
  patchHatchingShader,
  type HatchingOptions,
} from "./hatching.ts";

const options: HatchingOptions = {
  ink: "#5A4632",
  night: { tint: "#3B4668", ink: "#10141F", glow: "#FFC870", glowSoft: "#FFE3AA", lit: 0.5 },
  spacing: 0.9,
  lineRatio: 0.22,
  threshold: 0.72,
  crossThreshold: 0.5,
  opacity: 0.75,
  grain: 0.07,
  fullLight: 1,
  windows: {
    level: 3,
    sill: 1,
    height: 1.3,
    width: 0.9,
    spacing: 3.4,
    margin: 1.6,
    gap: 0.2,
    headroom: 0.3,
    ink: 0.7,
  },
};

function standardShader(): WebGLProgramParametersWithUniforms {
  const { vertexShader, fragmentShader, uniforms } = ShaderLib.standard;
  return { vertexShader, fragmentShader, uniforms: { ...uniforms } } as WebGLProgramParametersWithUniforms;
}

describe("patchHatchingShader", () => {
  it("passes every tuning value to the shader as a uniform", () => {
    const shader = standardShader();
    patchHatchingShader(shader, options);
    expect(shader.uniforms.uHatchInk?.value).toEqual(new Color(options.ink));
    expect(
      [
        "uHatchSpacing",
        "uHatchLine",
        "uHatchThreshold",
        "uHatchCross",
        "uHatchOpacity",
        "uHatchGrain",
        "uHatchFullLight",
      ].map((name) => shader.uniforms[name]?.value as unknown),
    ).toEqual([0.9, 0.22, 0.72, 0.5, 0.75, 0.07, 1]);
  });

  it("hands the world position and normal to the fragment shader and inks before the output", () => {
    const shader = standardShader();
    patchHatchingShader(shader, options);
    expect(shader.vertexShader).toContain("vHatchWorld = (modelMatrix * hatchLocal).xyz;");
    expect(shader.vertexShader).toContain("vHatchNormal = normalize(mat3(modelMatrix) * hatchNormal);");
    expect(shader.fragmentShader).toContain("varying vec3 vHatchWorld;");
    expect(shader.vertexShader).toContain("hatchLocal = instanceMatrix * hatchLocal;");
    const ink = shader.fragmentShader.indexOf("outgoingLight = mix(paper, inkColor, ink);");
    const output = shader.fragmentShader.indexOf("#include <opaque_fragment>");
    expect(ink).toBeGreaterThan(0);
    expect(ink).toBeLessThan(output);
  });

  it("shades the paper under the clouds once per vertex, not once per pixel", () => {
    const shader = standardShader();
    patchHatchingShader(shader, options);
    expect(shader.uniforms.uClouds).toBe(cloudUniform);
    expect(shader.vertexShader).toContain("vHatchCloud = cloudShade(vHatchWorld.xz);");
    expect(shader.fragmentShader).not.toContain("cloudShade(");
    expect(shader.fragmentShader).toContain("* vHatchCloud;");
  });

  it("finds every hook it needs in the standard material of this version of three", () => {
    const { vertexShader, fragmentShader } = ShaderLib.standard;
    for (const hook of ["#include <common>", "#include <fog_vertex>"]) expect(vertexShader).toContain(hook);
    for (const hook of ["#include <common>", "#include <opaque_fragment>"])
      expect(fragmentShader).toContain(hook);
  });
});

describe("windows", () => {
  it("reads the facade attribute and draws windows into the ink", () => {
    const shader = standardShader();
    patchHatchingShader(shader, options);
    expect(shader.vertexShader).toContain("attribute vec4 facade;");
    expect(shader.vertexShader).toContain("vHatchFacade = facade;");
    expect(shader.fragmentShader).toContain("vec4 window = hatchWindow(vHatchFacade, glow);");
    expect(shader.fragmentShader).toContain("window.x * uWindowInk * (1.0 - uNight)");
    expect(
      [
        "uWindowLevel",
        "uWindowSill",
        "uWindowHeight",
        "uWindowWidth",
        "uWindowSpacing",
        "uWindowGap",
        "uWindowInk",
      ].map((name) => shader.uniforms[name]?.value as unknown),
    ).toEqual([3, 1, 1.3, 0.9, 3.4, 0.2, 0.7]);
  });
});

describe("night", () => {
  it("shares one night uniform among every material, so the whole town changes at once", () => {
    const first = standardShader();
    const second = standardShader();
    patchHatchingShader(first, options);
    patchHatchingShader(second, options);
    expect(first.uniforms["uNight"]).toBe(nightUniform);
    expect(second.uniforms["uNight"]).toBe(nightUniform);
    expect(first.uniforms["uNightLit"]?.value).toBe(0.5);
  });

  it("tints the paper, darkens the ink and lights some windows as the night comes in", () => {
    const shader = standardShader();
    patchHatchingShader(shader, options);
    expect(shader.fragmentShader).toContain("paper = mix(paper, paper * uNightTint, uNight);");
    expect(shader.fragmentShader).toContain("vec3 inkColor = mix(uHatchInk, uNightInk, uNight);");
    expect(shader.fragmentShader).toContain("mix(inkColor, glow, window.y), window.x * uNight");
    expect(shader.fragmentShader).toContain("mix(uNightGlow, uNightGlowSoft, warmth)");
  });
});

describe("applyHatching", () => {
  it("leaves a building unlit at night unless it is floodlit, and aims the light at its height", () => {
    const plain = standardShader();
    patchHatchingShader(plain, options);
    expect(plain.uniforms["uFlood"]).toBe(NO_FLOODLIGHT.strength);
    const light = createFloodlight("#FFF1DC", 0.9);
    aimFloodlight(light, 250, 280);
    const lit = standardShader();
    patchHatchingShader(lit, { ...options, flood: light });
    expect(lit.uniforms["uFlood"]).toEqual({ value: 0.9 });
    expect(lit.uniforms["uFloodBase"]).toEqual({ value: 250 });
    expect(lit.uniforms["uFloodTop"]).toEqual({ value: 280 });
    expect(lit.fragmentShader).toContain("float flood = uFlood * uNight");
  });

  it("patches the material when it compiles and shares one program among hatched materials", () => {
    const material = applyHatching(new MeshStandardMaterial(), options);
    const shader = standardShader();
    material.onBeforeCompile(shader, undefined as never);
    expect(shader.uniforms.uHatchSpacing?.value).toBe(0.9);
    expect(material.customProgramCacheKey()).toBe(HATCHING_CACHE_KEY);
  });
});
