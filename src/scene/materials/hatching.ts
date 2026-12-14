import { Color, Vector4, type MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from "three";
import { CLOUDS } from "../../domain/sky/clouds.ts";

export type NightOptions = {
  readonly tint: string;
  readonly ink: string;
  readonly glow: string;
  readonly lit: number;
};

export type HatchingOptions = {
  readonly ink: string;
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

export const HATCHING_CACHE_KEY = "coria-hatching-7";
export const CLOUD_SHADOWS = CLOUDS.count;
export const CLOUD_SHADOW_STRENGTH = 0.16;

export const nightUniform = { value: 0 };
export const cloudUniform = { value: Array.from({ length: CLOUD_SHADOWS }, () => new Vector4(0, 0, 1, 0)) };

const VERTEX_HEADER = /* glsl */ `
attribute vec4 facade;
varying vec4 vHatchFacade;
varying vec3 vHatchWorld;
varying vec3 vHatchNormal;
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
uniform vec3 uNightTint;
uniform vec3 uNightInk;
uniform vec3 uNightGlow;
uniform float uNightLit;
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

vec3 hatchWindow(vec4 facade) {
  vec2 pixel = fwidth(facade.xy);
  facade.zw = floor(facade.zw * 20.0 + 0.5) / 20.0;
  float level = floor(facade.y / uWindowLevel);
  float inLevel = facade.y - level * uWindowLevel;
  float count = floor((facade.z - uWindowMargin) / uWindowSpacing);
  float spacing = facade.z / max(count, 1.0);
  float column = floor(facade.x / spacing);
  float offset = facade.x - (column + 0.5) * spacing;
  vec2 outside = vec2(
    abs(offset) - uWindowWidth * 0.5,
    abs(inLevel - uWindowSill - uWindowHeight * 0.5) - uWindowHeight * 0.5
  );
  float inside = (1.0 - smoothstep(-pixel.x, pixel.x, outside.x)) * (1.0 - smoothstep(-pixel.y, pixel.y, outside.y));
  float allowed = step(0.5, facade.z) * step(1.0, count) * step(0.0, level)
    * step(level * uWindowLevel + uWindowSill + uWindowHeight, facade.w - uWindowHeadroom)
    * step(uWindowGap, hatchHash(vec2(column, level) + floor(facade.zw * 20.0 + 0.5) * vec2(0.0137, 0.0291)));
  float fade = 1.0 - smoothstep(0.12, 0.3, max(pixel.x, pixel.y));
  float lit = step(hatchHash(vec2(column + 17.0, level + 5.0) + floor(facade.zw * 20.0 + 0.5) * vec2(0.0211, 0.0173)), uNightLit * uNight);
  return vec3(inside * allowed * fade, lit, allowed * lit * (1.0 - fade) * 0.45);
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
  vec3 window = hatchWindow(vHatchFacade);
  float ink = max(max(single, cross) * uHatchOpacity, window.x * uWindowInk * (1.0 - uNight));
  float grain = hatchNoise(vHatchWorld.xz * 0.35) * 0.6 + hatchNoise(vHatchWorld.xz * 1.7) * 0.4;
  vec3 paper = diffuseColor.rgb * (1.0 - uHatchGrain * (grain - 0.5));
  paper *= mix(0.9, 1.0, smoothstep(0.35, 0.9, hatchLight));
  paper *= 1.0 - ${CLOUD_SHADOW_STRENGTH} * cloudShade(vHatchWorld.xz);
  paper = mix(paper, paper * uNightTint, uNight);
  vec3 inkColor = mix(uHatchInk, uNightInk, uNight);
  outgoingLight = mix(paper, inkColor, ink);
  outgoingLight = mix(outgoingLight, mix(inkColor, uNightGlow, window.y), window.x * uNight);
  outgoingLight = mix(outgoingLight, uNightGlow, window.z * uNight);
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
  shader.uniforms.uNightTint = { value: new Color(options.night.tint) };
  shader.uniforms.uNightInk = { value: new Color(options.night.ink) };
  shader.uniforms.uNightGlow = { value: new Color(options.night.glow) };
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
