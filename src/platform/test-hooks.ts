import { wantsFrameRate } from "./frameRate.ts";

export type RenderStats = { calls: number; triangles: number; points: number; lines: number };

export type Triple = [x: number, y: number, z: number];

export type TestHooks = {
  renderStats?: () => RenderStats;
  lookAt?: (position: Triple, target: Triple) => Promise<void>;
  groundAt?: (x: number, z: number) => number;
  setQuality?: (quality: "full" | "flat") => void;
  materials?: () => string[];
  landmarks?: () => LandmarkState[];
  camera?: () => CameraState;
  markerAt?: (id: string) => { x: number; y: number } | null;
  markerGroups?: () => MarkerGroup[];
  sketchedCity?: () => boolean;
  night?: () => number;
  lifeTime?: (seconds: number) => void;
};

export type MarkerGroup = { ids: string[]; x: number; y: number };

export type CameraState = { position: Triple; target: Triple; focal: Triple };

export type LandmarkState = { id: string; dimmed: boolean; pointed: boolean; markerOpacity: number };

declare global {
  interface Window {
    __coria?: TestHooks;
  }
}

export function isTestMode(): boolean {
  if (import.meta.env.MODE === "production") return false;
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).has("prueba");
}

export function drawsOnDemand(): boolean {
  return isTestMode() && !wantsFrameRate();
}

export function exposeTestHook<K extends keyof TestHooks>(key: K, value: NonNullable<TestHooks[K]>): void {
  if (import.meta.env.MODE === "production") return;
  if (!isTestMode()) return;
  window.__coria = { ...window.__coria, [key]: value };
}

export function markSceneReady(ready: boolean): void {
  if (ready) document.body.dataset.sceneReady = "true";
  else delete document.body.dataset.sceneReady;
}
