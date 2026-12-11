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
};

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
}));
