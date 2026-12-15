import { useEffect, useMemo } from "react";
import { useAppStore } from "../../state/store.ts";
import { createSceneMaterial, type InkedMaterialOptions } from "./inked.ts";

export function useInkedMaterial({ color, vertexColors, map, flood }: InkedMaterialOptions) {
  const quality = useAppStore((state) => state.quality);
  const material = useMemo(
    () =>
      createSceneMaterial(
        {
          ...(color === undefined ? {} : { color }),
          ...(vertexColors === undefined ? {} : { vertexColors }),
          ...(map === undefined ? {} : { map }),
          ...(flood === undefined ? {} : { flood }),
        },
        quality,
      ),
    [color, vertexColors, map, flood, quality],
  );
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  return material;
}
