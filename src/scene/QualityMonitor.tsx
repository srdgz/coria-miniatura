import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { lowerResolution } from "../domain/view/quality.ts";
import { exposeTestHook, isTestMode } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";

export const MIN_FPS = 30;

export function QualityMonitor() {
  const setQuality = useAppStore((state) => state.setQuality);
  const get = useThree((state) => state.get);
  const testing = isTestMode();

  useEffect(() => {
    exposeTestHook("setQuality", setQuality);
  }, [setQuality]);

  if (testing) return null;
  return (
    <PerformanceMonitor
      ms={500}
      iterations={10}
      bounds={() => [MIN_FPS, Number.POSITIVE_INFINITY]}
      onDecline={() => {
        const state = get();
        const next = lowerResolution(state.viewport.dpr);
        if (next === null) setQuality("flat");
        else state.setDpr(next);
      }}
    />
  );
}
