import { MeshStandardMaterial, MeshToonMaterial, type BufferGeometry, type Texture } from "three";
import type { Quality } from "../../state/store.ts";
import { LEVEL_HEIGHT_M } from "../../domain/city/classify.ts";
import { inkStyle, lighting, nightStyle, windowStyle } from "../../theme/tokens.ts";
import { edgesGeometry } from "../geometry/edges.ts";
import { applyHatching, type Floodlight, type HatchingOptions } from "./hatching.ts";

export const FULL_LIGHT = (lighting.hemisphere + lighting.sun) / Math.PI;

export const hatchingOptions: HatchingOptions = {
  ink: inkStyle.color,
  night: {
    tint: nightStyle.tint,
    ink: nightStyle.ink,
    glow: nightStyle.windowGlow,
    glowSoft: nightStyle.windowGlowSoft,
    lit: nightStyle.windowLit,
  },
  spacing: inkStyle.hatchSpacingM,
  lineRatio: inkStyle.hatchLineRatio,
  threshold: inkStyle.hatchThreshold,
  crossThreshold: inkStyle.crossHatchThreshold,
  opacity: inkStyle.hatchOpacity,
  grain: inkStyle.paperGrain,
  fullLight: FULL_LIGHT,
  windows: {
    level: LEVEL_HEIGHT_M,
    sill: windowStyle.sillM,
    height: windowStyle.heightM,
    width: windowStyle.widthM,
    spacing: windowStyle.spacingM,
    margin: windowStyle.marginM,
    gap: windowStyle.gap,
    headroom: windowStyle.headroomM,
    ink: windowStyle.ink,
  },
};

export type InkedMaterialOptions = {
  readonly color?: string;
  readonly vertexColors?: boolean;
  readonly map?: Texture | null;
  readonly flood?: Floodlight | undefined;
};

export function createInkedMaterial({
  color = "#FFFFFF",
  vertexColors = false,
  map = null,
  flood,
}: InkedMaterialOptions) {
  const material = new MeshStandardMaterial({
    color,
    vertexColors,
    map,
    roughness: 1,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  return applyHatching(material, flood === undefined ? hatchingOptions : { ...hatchingOptions, flood });
}

export function createFlatMaterial({
  color = "#FFFFFF",
  vertexColors = false,
  map = null,
}: InkedMaterialOptions) {
  return new MeshToonMaterial({
    color,
    vertexColors,
    map,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

export function createSceneMaterial(options: InkedMaterialOptions, quality: Quality) {
  return quality === "flat" ? createFlatMaterial(options) : createInkedMaterial(options);
}

export function inkEdges(
  geometry: BufferGeometry,
  thresholdDeg: number = inkStyle.edgeThresholdDeg,
): BufferGeometry {
  return edgesGeometry(geometry, thresholdDeg);
}
