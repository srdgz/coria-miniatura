import type { Category, LandmarkId } from "../domain/landmarks/catalogue.ts";
import type { Lighting } from "../domain/view/lighting.ts";
import { create } from "zustand";

export type SceneStatus = "loading" | "ready" | "lost" | "failed";

export type Quality = "full" | "flat";

export type AppState = {
  sceneStatus: SceneStatus;
  quality: Quality;
  setSceneStatus: (status: SceneStatus) => void;
  setQuality: (quality: Quality) => void;
  categoryFilter: Category | null;
  setCategoryFilter: (category: Category | null) => void;
  pointedLandmark: LandmarkId | null;
  setPointedLandmark: (id: LandmarkId | null) => void;
  openLandmark: LandmarkId | null;
  setOpenLandmark: (id: LandmarkId | null) => void;
  exploring: boolean;
  setExploring: (exploring: boolean) => void;
  placeChapter: number;
  setPlaceChapter: (placeChapter: number) => void;
  coveredView: CoveredView;
  setCoveredView: (covered: CoveredView) => void;
  requestedLandmark: LandmarkId | null;
  requestLandmark: (id: LandmarkId | null) => void;
  lighting: Lighting;
  setLighting: (lighting: Lighting) => void;
  viewRequest: ViewRequest | null;
  requestView: (kind: ZoomOrReset) => void;
  requestMove: (right: number, forward: number) => void;
  requestFocus: (target: readonly [number, number, number], distance: number) => void;
  lifePaused: boolean;
  setLifePaused: (paused: boolean) => void;
  sound: boolean;
  setSound: (sound: boolean) => void;
  fiesta: boolean;
  setFiesta: (fiesta: boolean) => void;
  frameRate: FrameRate | null;
  setFrameRate: (frameRate: FrameRate) => void;
};

export type FrameRate = { readonly fps: number; readonly dpr: number };

export type ZoomOrReset = "zoom-in" | "zoom-out" | "reset";

export type ViewRequest = (
  | { readonly kind: ZoomOrReset }
  | { readonly kind: "move"; readonly right: number; readonly forward: number }
  | { readonly kind: "focus"; readonly target: readonly [number, number, number]; readonly distance: number }
) & { readonly serial: number };

export type CoveredView = {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
};

export const UNCOVERED: CoveredView = { top: 0, right: 0, bottom: 0, left: 0 };

export const useAppStore = create<AppState>()((set) => ({
  sceneStatus: "loading",
  quality: "full",
  setSceneStatus: (sceneStatus) => {
    set({ sceneStatus });
  },
  setQuality: (quality) => {
    set({ quality });
  },
  categoryFilter: null,
  setCategoryFilter: (categoryFilter) => {
    set({ categoryFilter });
  },
  pointedLandmark: null,
  setPointedLandmark: (pointedLandmark) => {
    set({ pointedLandmark });
  },
  openLandmark: null,
  setOpenLandmark: (openLandmark) => {
    set((state) =>
      state.openLandmark === openLandmark ? state : { openLandmark, exploring: false, placeChapter: 0 },
    );
  },
  exploring: false,
  setExploring: (exploring) => {
    set({ exploring });
  },
  placeChapter: 0,
  setPlaceChapter: (placeChapter) => {
    set({ placeChapter });
  },
  coveredView: UNCOVERED,
  setCoveredView: (coveredView) => {
    set({ coveredView });
  },
  requestedLandmark: null,
  requestLandmark: (requestedLandmark) => {
    set({ requestedLandmark });
  },
  lighting: "day",
  setLighting: (lighting) => {
    set({ lighting });
  },
  viewRequest: null,
  requestView: (kind) => {
    set((state) => ({ viewRequest: { kind, serial: (state.viewRequest?.serial ?? 0) + 1 } }));
  },
  requestFocus: (target, distance) => {
    set((state) => ({
      viewRequest: { kind: "focus", target, distance, serial: (state.viewRequest?.serial ?? 0) + 1 },
    }));
  },
  requestMove: (right, forward) => {
    set((state) => ({
      viewRequest: { kind: "move", right, forward, serial: (state.viewRequest?.serial ?? 0) + 1 },
    }));
  },
  lifePaused: false,
  setLifePaused: (lifePaused) => {
    set({ lifePaused });
  },
  sound: false,
  setSound: (sound) => {
    set({ sound });
  },
  fiesta: false,
  setFiesta: (fiesta) => {
    set({ fiesta });
  },
  frameRate: null,
  setFrameRate: (frameRate) => {
    set({ frameRate });
  },
}));
