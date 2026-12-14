import type { Category, LandmarkId } from "../domain/landmarks/catalogue.ts";
import type { Lighting } from "../domain/view/lighting.ts";
import type { LifeRef, Resident } from "../domain/life/residents.ts";
import { create } from "zustand";

export type SceneStatus = "loading" | "ready" | "failed";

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
  coveredView: CoveredView;
  setCoveredView: (covered: CoveredView) => void;
  requestedLandmark: LandmarkId | null;
  requestLandmark: (id: LandmarkId | null) => void;
  lighting: Lighting;
  setLighting: (lighting: Lighting) => void;
  viewRequest: ViewRequest | null;
  requestView: (kind: ViewRequest["kind"]) => void;
  residents: readonly Resident[];
  setResidents: (residents: readonly Resident[]) => void;
  selectedLife: LifeRef | null;
  selectLife: (ref: LifeRef | null) => void;
  following: boolean;
  setFollowing: (following: boolean) => void;
  lifePaused: boolean;
  setLifePaused: (paused: boolean) => void;
};

export type ViewRequest = { readonly kind: "zoom-in" | "zoom-out" | "reset"; readonly serial: number };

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
      state.openLandmark === openLandmark
        ? state
        : {
            openLandmark,
            exploring: false,
            ...(openLandmark === null ? {} : { selectedLife: null, following: false }),
          },
    );
  },
  exploring: false,
  setExploring: (exploring) => {
    set({ exploring });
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
  residents: [],
  setResidents: (residents) => {
    set({ residents });
  },
  selectedLife: null,
  selectLife: (selectedLife) => {
    set((state) =>
      state.selectedLife?.kind === selectedLife?.kind && state.selectedLife?.index === selectedLife?.index
        ? state
        : { selectedLife, following: false },
    );
  },
  following: false,
  setFollowing: (following) => {
    set({ following });
  },
  lifePaused: false,
  setLifePaused: (lifePaused) => {
    set({ lifePaused });
  },
}));
