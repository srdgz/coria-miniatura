import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Mesh, type Material } from "three";
import { exposeTestHook, markSceneReady } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";

const FRAMES_BEFORE_READY = 3;

export function ReadySignal() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const setSceneStatus = useAppStore((state) => state.setSceneStatus);
  const frames = useRef(0);

  useEffect(() => {
    exposeTestHook("renderStats", () => ({ ...gl.info.render }));
    exposeTestHook("materials", () => {
      const types = new Set<string>();
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          for (const material of [object.material].flat() as Material[]) types.add(material.type);
        }
      });
      return [...types].sort();
    });
    return () => {
      markSceneReady(false);
      if (useAppStore.getState().sceneStatus !== "failed") setSceneStatus("loading");
    };
  }, [gl, scene, setSceneStatus]);

  useFrame(({ invalidate }) => {
    if (frames.current > FRAMES_BEFORE_READY) return;
    frames.current += 1;
    invalidate();
    if (frames.current === FRAMES_BEFORE_READY) {
      setSceneStatus("ready");
      markSceneReady(true);
    }
  });

  return null;
}
