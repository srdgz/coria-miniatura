import { Color, Vector4, type MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from "three";
import { CLOUDS } from "../../domain/sky/clouds.ts";

export type NightOptions = {
  readonly tint: string;
  readonly ink: string;
  readonly glow: string;
  readonly glowSoft: string;
  readonly lit: number;
};

export type Floodlight = {
  readonly strength: { value: number };
  readonly base: { value: number };
  readonly top: { value: number };
  readonly color: Color;
};

export const NO_FLOODLIGHT: Floodlight = {
  strength: { value: 0 },
  base: { value: 0 },
  top: { value: 1 },
  color: new Color("#FFFFFF"),
};

export function createFloodlight(color: string, strength: number): Floodlight {
  return { strength: { value: strength }, base: { value: 0 }, top: { value: 1 }, color: new Color(color) };
}

export function aimFloodlight(light: Floodlight, base: number, top: number): void {
  light.base.value = base;
  light.top.value = top;
}

export type HatchingOptions = {
  readonly ink: string;
  readonly flood?: Floodlight | undefined;
  readonly night: NightOptions;
  readonly spacing: number;
  readonly lineRatio: number;
  readonly threshold: number;
  readonly crossThreshold: number;
  readonly opacity: number;
  readonly grain: number;
  readonly fullLight: number;
  readonly windows: WindowOptions;
};

export type WindowOptions = {
  readonly level: number;
  readonly sill: number;
  readonly height: number;
  readonly width: number;
  readonly spacing: number;
  readonly margin: number;
  readonly gap: number;
  readonly headroom: number;
  readonly ink: number;
};

export const HATCHING_CACHE_KEY = "coria-hatching-10";
export const CLOUD_SHADOWS = CLOUDS.count;
export const CLOUD_SHADOW_STRENGTH = 0.16;

export const nightUniform = { value: 0 };
export const cloudUniform = { value: Array.from({ length: CLOUD_SHADOWS }, () => new Vector4(0, 0, 1, 0)) };

const VERTEX_HEADER = /* glsl */ `
attribute vec4 facade;
varying vec4 vHatchFacade;
varying vec3 vHatchWorld;
varying vec3 vHatchNormal;
varying float vHatchCloud;
uniform vec4 uClouds[${CLOUD_SHADOWS}];

float cloudShade(vec2 point) {
  float shade = 0.0;
  for (int index = 0; index < ${CLOUD_SHADOWS}; index++) {
    vec4 cloud = uClouds[index];
    float away = length(point - cloud.xy) / cloud.z;
    shade = max(shade, cloud.w * (1.0 - smoothstep(0.35, 1.0, away)));
  }
  return shade;
}
`;

const VERTEX_BODY = /* glsl */ `
vHatchFacade = facade;
vec4 hatchLocal = vec4(transformed, 1.0);
vec3 hatchNormal = objectNormal;
#ifdef USE_INSTANCING
hatchLocal = instanceMatrix * hatchLocal;
hatchNormal = mat3(instanceMatrix) * hatchNormal;
#endif
vHatchWorld = (modelMatrix * hatchLocal).xyz;
vHatchNormal = normalize(mat3(modelMatrix) * hatchNormal);
vHatchCloud = cloudShade(vHatchWorld.xz);
`;

const FRAGMENT_HEADER = /* glsl */ `
varying vec4 vHatchFacade;
varying vec3 vHatchWorld;
uniform float uWindowLevel;
uniform float uWindowSill;
uniform float uWindowHeight;
uniform float uWindowWidth;
uniform float uWindowSpacing;
uniform float uWindowMargin;
uniform float uWindowGap;
uniform float uWindowHeadroom;
uniform float uWindowInk;
uniform float uNight;
uniform float uFlood;
uniform float uFloodBase;
uniform float uFloodTop;
uniform vec3 uFloodColor;
uniform vec3 uNightTint;
uniform vec3 uNightInk;
uniform vec3 uNightGlow;
uniform vec3 uNightGlowSoft;
uniform float uNightLit;
varying float vHatchCloud;
varying vec3 vHatchNormal;
uniform vec3 uHatchInk;
uniform float uHatchSpacing;
uniform float uHatchLine;
uniform float uHatchThreshold;
uniform float uHatchCross;
uniform float uHatchOpacity;
uniform float uHatchGrain;
uniform float uHatchFullLight;

float hatchHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float hatchNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hatchHash(i), hatchHash(i + vec2(1.0, 0.0)), u.x),
    mix(hatchHash(i + vec2(0.0, 1.0)), hatchHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float hatchStripes(float s) {
  float width = fwidth(s);
  float distanceToLine = 0.5 - abs(fract(s) - 0.5);
  float line = 1.0 - smoothstep(uHatchLine * 0.5 - width, uHatchLine * 0.5 + width, distanceToLine);
  return mix(line, uHatchLine, smoothstep(0.3, 0.7, width));
}

vec4 hatchWindow(vec4 facade, out vec3 glow) {
  vec2 pixel = max(fwidth(facade.xy), vec2(1e-4));
  facade.zw = floor(facade.zw * 20.0 + 0.5) / 20.0;
  vec2 wall = floor(facade.zw * 20.0 + 0.5);
  float level = floor(facade.y / uWindowLevel);
  float inLevel = facade.y - level * uWindowLevel;
  float count = floor((facade.z - uWindowMargin) / uWindowSpacing);
  float spacing = facade.z / max(count, 1.0);
  float column = floor(facade.x / spacing);
  float offset = facade.x - (column + 0.5) * spacing;
  float rise = inLevel - uWindowSill - uWindowHeight * 0.5;
  vec2 outside = vec2(abs(offset) - uWindowWidth * 0.5, abs(rise) - uWindowHeight * 0.5);
  float inside = (1.0 - smoothstep(-pixel.x, pixel.x, outside.x)) * (1.0 - smoothstep(-pixel.y, pixel.y, outside.y));
  vec2 cell = vec2(column, level);
  float allowed = step(0.5, facade.z) * step(1.0, count) * step(0.0, level)
    * step(level * uWindowLevel + uWindowSill + uWindowHeight, facade.w - uWindowHeadroom)
    * step(uWindowGap, hatchHash(cell + wall * vec2(0.0137, 0.0291)));
  glow = uNightGlow;
  if (allowed < 0.5) return vec4(0.0);
  float fade = 1.0 - smoothstep(0.12, 0.3, max(pixel.x, pixel.y));
  float pick = hatchHash(cell + vec2(17.0, 5.0) + wall * vec2(0.0211, 0.0173));
  float lit = allowed * step(pick, uNightLit * uNight);
  float warmth = fract(pick * 37.0);
  float strength = mix(0.62, 1.0, fract(pick * 91.0));
  glow = mix(uNightGlow, uNightGlowSoft, warmth) * strength;
  vec2 local = vec2(offset / (uWindowWidth * 0.5), rise / (uWindowHeight * 0.5));
  float depth = 0.7 + 0.3 * (1.0 - clamp(0.5 * (local.y + 1.0) * 0.8 + abs(local.x) * 0.35, 0.0, 1.0));
  float mullion = 1.0 - smoothstep(0.0, pixel.x * 1.5, abs(offset) - 0.04);
  float transom = 1.0 - smoothstep(0.0, pixel.y * 1.5, abs(rise - uWindowHeight * 0.18) - 0.04);
  float bars = max(mullion, transom) * fade;
  float edge = max(outside.x, outside.y);
  float halo = lit * step(0.0, edge) * (1.0 - smoothstep(0.0, 0.5, edge)) * 0.18 * fade;
  float coverage = (uWindowWidth * uWindowHeight) / max(spacing * uWindowLevel, 1e-3);
  return vec4(inside * allowed * fade, lit * depth * (1.0 - bars * 0.85), halo, lit * (1.0 - fade) * coverage * 2.2);
}

vec2 hatchPlane(vec3 position, vec3 normal) {
  vec3 n = abs(normal);
  if (n.y >= n.x && n.y >= n.z) return position.xz;
  if (n.x >= n.z) return position.zy;
  return position.xy;
}
`;

const FRAGMENT_BODY = /* glsl */ `
{
  const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
  float hatchLight = dot(outgoingLight, luma) / max(dot(diffuseColor.rgb, luma), 1e-4) / uHatchFullLight;
  vec2 plane = hatchPlane(vHatchWorld, vHatchNormal) / uHatchSpacing;
  float single = hatchStripes(plane.x + plane.y) * (1.0 - smoothstep(uHatchThreshold - 0.04, uHatchThreshold + 0.04, hatchLight));
  float cross = hatchStripes(plane.x - plane.y) * (1.0 - smoothstep(uHatchCross - 0.04, uHatchCross + 0.04, hatchLight));
  vec3 glow;
  vec4 window = hatchWindow(vHatchFacade, glow);
  float ink = max(max(single, cross) * uHatchOpacity, window.x * uWindowInk * (1.0 - uNight));
  float grain = hatchNoise(vHatchWorld.xz * 0.35) * 0.6 + hatchNoise(vHatchWorld.xz * 1.7) * 0.4;
  vec3 paper = diffuseColor.rgb * (1.0 - uHatchGrain * (grain - 0.5));
  paper *= mix(0.9, 1.0, smoothstep(0.35, 0.9, hatchLight));
  paper *= 1.0 - ${CLOUD_SHADOW_STRENGTH} * vHatchCloud;
  vec3 lit = paper;
  paper = mix(paper, paper * uNightTint, uNight);
  vec3 inkColor = mix(uHatchInk, uNightInk, uNight);
  float floodRise = clamp((vHatchWorld.y - uFloodBase) / max(uFloodTop - uFloodBase, 1.0), 0.0, 1.0);
  float floodFacing = 1.0 - 0.55 * smoothstep(0.5, 0.9, abs(normalize(vHatchNormal).y));
  float flood = uFlood * uNight * mix(1.0, 0.5, floodRise * floodRise) * floodFacing;
  paper = mix(paper, lit * uFloodColor, flood);
  inkColor = mix(inkColor, uHatchInk * 1.4, flood);
  outgoingLight = mix(paper, inkColor, ink);
  outgoingLight = mix(outgoingLight, mix(inkColor, glow, window.y), window.x * uNight);
  outgoingLight = mix(outgoingLight, glow, (window.z + window.w) * uNight);
}
`;

export function patchHatchingShader(
  shader: WebGLProgramParametersWithUniforms,
  options: HatchingOptions,
): void {
  const ink = new Color(options.ink);
  shader.uniforms.uHatchInk = { value: ink };
  shader.uniforms.uHatchSpacing = { value: options.spacing };
  shader.uniforms.uHatchLine = { value: options.lineRatio };
  shader.uniforms.uHatchThreshold = { value: options.threshold };
  shader.uniforms.uHatchCross = { value: options.crossThreshold };
  shader.uniforms.uHatchOpacity = { value: options.opacity };
  shader.uniforms.uHatchGrain = { value: options.grain };
  shader.uniforms.uHatchFullLight = { value: options.fullLight };
  const { windows } = options;
  shader.uniforms.uWindowLevel = { value: windows.level };
  shader.uniforms.uWindowSill = { value: windows.sill };
  shader.uniforms.uWindowHeight = { value: windows.height };
  shader.uniforms.uWindowWidth = { value: windows.width };
  shader.uniforms.uWindowSpacing = { value: windows.spacing };
  shader.uniforms.uWindowMargin = { value: windows.margin };
  shader.uniforms.uWindowGap = { value: windows.gap };
  shader.uniforms.uWindowHeadroom = { value: windows.headroom };
  shader.uniforms.uWindowInk = { value: windows.ink };
  shader.uniforms.uNight = nightUniform;
  const flood = options.flood ?? NO_FLOODLIGHT;
  shader.uniforms.uFlood = flood.strength;
  shader.uniforms.uFloodBase = flood.base;
  shader.uniforms.uFloodTop = flood.top;
  shader.uniforms.uFloodColor = { value: flood.color };
  shader.uniforms.uNightTint = { value: new Color(options.night.tint) };
  shader.uniforms.uNightInk = { value: new Color(options.night.ink) };
  shader.uniforms.uNightGlow = { value: new Color(options.night.glow) };
  shader.uniforms.uNightGlowSoft = { value: new Color(options.night.glowSoft) };
  shader.uniforms.uNightLit = { value: options.night.lit };
  shader.uniforms.uClouds = cloudUniform;

  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${VERTEX_HEADER}`)
    .replace("#include <fog_vertex>", `#include <fog_vertex>\n${VERTEX_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${FRAGMENT_HEADER}`)
    .replace("#include <opaque_fragment>", `${FRAGMENT_BODY}\n#include <opaque_fragment>`);
}

export function applyHatching(
  material: MeshStandardMaterial,
  options: HatchingOptions,
): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    patchHatchingShader(shader, options);
  };
  material.customProgramCacheKey = () => HATCHING_CACHE_KEY;
  return material;
}
