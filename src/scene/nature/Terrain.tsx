import { useEffect, useMemo } from "react";
import type { Texture } from "three";
import { draft, palette } from "../../theme/tokens.ts";
import { terrainGeometry, type TerrainBlock } from "../geometry/builders.ts";

type TerrainProps = TerrainBlock & { readonly ground?: Texture };

export function Terrain({ map, rect, bottom, ground }: TerrainProps) {
  const geometry = useMemo(() => terrainGeometry({ map, rect, bottom }), [map, rect, bottom]);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return (
    <mesh name="terrain" geometry={geometry} receiveShadow>
      <meshStandardMaterial
        attach="material-0"
        color={ground === undefined ? palette.paper : "#FFFFFF"}
        map={ground ?? null}
        roughness={1}
        metalness={0}
      />
      <meshStandardMaterial attach="material-1" color={draft.section} roughness={1} metalness={0} />
    </mesh>
  );
}
