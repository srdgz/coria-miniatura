import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { exposeTestHook, isTestMode } from "../../platform/test-hooks.ts";
import { prefersReducedMotion } from "../../platform/media.ts";
import { useAppStore } from "../../state/store.ts";
import { nightStyle } from "../../theme/tokens.ts";
import { nightUniform } from "../materials/hatching.ts";
import { approach } from "./approach.ts";

export function NightFade() {
  const night = useAppStore((state) => state.lighting === "night");
  const instant = useMemo(() => isTestMode() || prefersReducedMotion(), []);

  useEffect(() => {
    exposeTestHook("night", () => nightUniform.value);
  }, []);

  useFrame((_, delta) => {
    const target = night ? 1 : 0;
    if (nightUniform.value === target) return;
    nightUniform.value = approach(nightUniform.value, target, delta, instant ? 0 : nightStyle.fadeSeconds);
  });

  return null;
}
