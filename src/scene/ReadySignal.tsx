import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { exposeTestHook, markSceneReady } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";

const FRAMES_BEFORE_READY = 3;

export function ReadySignal() {
  const gl = useThree((state) => state.gl);
  const setSceneStatus = useAppStore((state) => state.setSceneStatus);
  const frames = useRef(0);

  useEffect(() => {
    exposeTestHook("renderStats", () => ({ ...gl.info.render }));
    return () => {
      markSceneReady(false);
      setSceneStatus("loading");
    };
  }, [gl, setSceneStatus]);

  useFrame(() => {
    if (frames.current > FRAMES_BEFORE_READY) return;
    frames.current += 1;
    if (frames.current === FRAMES_BEFORE_READY) {
      setSceneStatus("ready");
      markSceneReady(true);
    }
  });

  return null;
}
