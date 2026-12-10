import { create } from "zustand";

export type SceneStatus = "loading" | "ready" | "failed";

export type AppState = {
  sceneStatus: SceneStatus;
  setSceneStatus: (status: SceneStatus) => void;
};

export const useAppStore = create<AppState>()((set) => ({
  sceneStatus: "loading",
  setSceneStatus: (sceneStatus) => {
    set({ sceneStatus });
  },
}));
