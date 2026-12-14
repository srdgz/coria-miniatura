import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { framesPerSecond } from "../domain/view/quality.ts";
import { useAppStore } from "../state/store.ts";

const SAMPLE_MS = 500;

export function FrameMeter() {
  const setFrameRate = useAppStore((state) => state.setFrameRate);
  const sample = useRef({ frames: 0, since: -1 });

  useFrame(({ viewport }) => {
    const now = performance.now();
    const current = sample.current;
    if (current.since < 0) current.since = now;
    current.frames += 1;
    const elapsed = now - current.since;
    if (elapsed < SAMPLE_MS) return;
    setFrameRate({ fps: framesPerSecond(current.frames, elapsed), dpr: viewport.dpr });
    sample.current = { frames: 0, since: now };
  });

  return null;
}
