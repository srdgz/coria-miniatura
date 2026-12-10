import { useEffect, useMemo } from "react";
import { createInkedMaterial, type InkedMaterialOptions } from "./inked.ts";

export function useInkedMaterial({ color, vertexColors, map }: InkedMaterialOptions) {
  const material = useMemo(
    () =>
      createInkedMaterial({
        ...(color === undefined ? {} : { color }),
        ...(vertexColors === undefined ? {} : { vertexColors }),
        ...(map === undefined ? {} : { map }),
      }),
    [color, vertexColors, map],
  );
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  return material;
}
