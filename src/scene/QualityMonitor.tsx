import { PerformanceMonitor } from "@react-three/drei";
import { useEffect } from "react";
import { exposeTestHook, isTestMode } from "../platform/test-hooks.ts";
import { useAppStore } from "../state/store.ts";

export const MIN_FPS = 30;

export function QualityMonitor() {
  const setQuality = useAppStore((state) => state.setQuality);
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
        setQuality("flat");
      }}
    />
  );
}
