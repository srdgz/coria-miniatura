import { useEffect, useMemo } from "react";
import type { Texture } from "three";
import { palette, terrainColors } from "../../theme/tokens.ts";
import { terrainGeometry, type TerrainBlock } from "../geometry/builders.ts";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type TerrainProps = TerrainBlock & { readonly ground?: Texture };

export function Terrain({ map, disc, rect, bottom, rings, segments, ground }: TerrainProps) {
  const geometry = useMemo(
    () => terrainGeometry({ map, disc, rect, bottom, rings, segments }),
    [map, disc, rect, bottom, rings, segments],
  );
  const surface = useInkedMaterial(
    ground === undefined ? { color: palette.paper } : { color: "#FFFFFF", map: ground },
  );
  const section = useInkedMaterial({ color: terrainColors.section });
  const materials = useMemo(() => [surface, section], [surface, section]);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return <mesh name="terrain" geometry={geometry} material={materials} receiveShadow />;
}
