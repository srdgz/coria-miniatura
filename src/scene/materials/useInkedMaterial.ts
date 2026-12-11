import { useEffect, useMemo } from "react";
import { useAppStore } from "../../state/store.ts";
import { createSceneMaterial, type InkedMaterialOptions } from "./inked.ts";

export function useInkedMaterial({ color, vertexColors, map }: InkedMaterialOptions) {
  const quality = useAppStore((state) => state.quality);
  const material = useMemo(
    () =>
      createSceneMaterial(
        {
          ...(color === undefined ? {} : { color }),
          ...(vertexColors === undefined ? {} : { vertexColors }),
          ...(map === undefined ? {} : { map }),
        },
        quality,
      ),
    [color, vertexColors, map, quality],
  );
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  return material;
}
