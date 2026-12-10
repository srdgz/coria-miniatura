import { useEffect, useMemo } from "react";
import type { Wall } from "../../domain/city/schema.ts";
import { draft } from "../../theme/tokens.ts";
import { prismGeometry, type HeightAt } from "../geometry/builders.ts";
import { wallPrism } from "../geometry/city.ts";

type CityWallsProps = { readonly walls: readonly Wall[]; readonly heightAt: HeightAt };

export function CityWalls({ walls, heightAt }: CityWallsProps) {
  const geometry = useMemo(
    () => prismGeometry(walls.map((wall) => wallPrism(wall, heightAt))),
    [walls, heightAt],
  );
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return (
    <mesh name="city-walls" geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={draft.wall} roughness={1} metalness={0} />
    </mesh>
  );
}
