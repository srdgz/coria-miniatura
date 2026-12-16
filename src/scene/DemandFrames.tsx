import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useAppStore } from "../state/store.ts";

export function DemandFrames() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const unsubscribe = useAppStore.subscribe(() => {
      invalidate();
    });
    const redraw = () => {
      invalidate();
    };
    document.fonts.addEventListener("loadingdone", redraw);
    return () => {
      unsubscribe();
      document.fonts.removeEventListener("loadingdone", redraw);
    };
  }, [invalidate]);

  return null;
}
