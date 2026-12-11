import type { Category, LandmarkId } from "../domain/landmarks/catalogue.ts";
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
};

export type CoveredView = { readonly top: number; readonly right: number; readonly bottom: number };

export const UNCOVERED: CoveredView = { top: 0, right: 0, bottom: 0 };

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
    set((state) => (state.openLandmark === openLandmark ? state : { openLandmark, exploring: false }));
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
}));
