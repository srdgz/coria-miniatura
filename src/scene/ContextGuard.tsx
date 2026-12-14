import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { markSceneReady } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";

const LOST_TIMEOUT_MS = 5000;
const FRAMES_AFTER_RESTORE = 3;

export function ContextGuard() {
  const element = useThree((state) => state.gl.domElement);
  const setSceneStatus = useAppStore((state) => state.setSceneStatus);
  const restoring = useRef<number | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const onLost = (event: Event) => {
      event.preventDefault();
      restoring.current = null;
      markSceneReady(false);
      setSceneStatus("lost");
      timer = window.setTimeout(() => {
        setSceneStatus("failed");
      }, LOST_TIMEOUT_MS);
    };
    const onRestored = () => {
      window.clearTimeout(timer);
      restoring.current = 0;
    };
    element.addEventListener("webglcontextlost", onLost);
    element.addEventListener("webglcontextrestored", onRestored);
    return () => {
      window.clearTimeout(timer);
      element.removeEventListener("webglcontextlost", onLost);
      element.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [element, setSceneStatus]);

  useFrame(() => {
    if (restoring.current === null) return;
    restoring.current += 1;
    if (restoring.current < FRAMES_AFTER_RESTORE) return;
    restoring.current = null;
    setSceneStatus("ready");
    markSceneReady(true);
  });

  return null;
}
