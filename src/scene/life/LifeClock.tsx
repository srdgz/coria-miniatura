import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { exposeTestHook, isTestMode } from "../../platform/test-hooks.ts";
import { TEST_LIFE_SECONDS, lifeClock } from "../../state/lifeClock.ts";
import { useAppStore } from "../../state/store.ts";

const LONGEST_STEP_S = 0.1;

export function LifeClock() {
  const frozen = useMemo(() => isTestMode(), []);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!frozen) return;
    lifeClock.seconds = TEST_LIFE_SECONDS;
    exposeTestHook("lifeTime", (seconds) => {
      lifeClock.seconds = seconds;
      invalidate();
    });
  }, [frozen, invalidate]);

  useFrame((_, delta) => {
    if (frozen || useAppStore.getState().lifePaused) return;
    lifeClock.seconds += Math.min(delta, LONGEST_STEP_S);
  }, -1);

  return null;
}
