import { useEffect, useMemo } from "react";
import type { Wall } from "../../domain/city/schema.ts";
import { useAppStore } from "../../state/store.ts";
import { palette, sketchStyle } from "../../theme/tokens.ts";
import { prismGeometry, type HeightAt } from "../geometry/builders.ts";
import { merlonPrisms, wallPrism } from "../geometry/city.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type CityWallsProps = { readonly walls: readonly Wall[]; readonly heightAt: HeightAt };

export function CityWalls({ walls, heightAt }: CityWallsProps) {
  const geometry = useMemo(
    () =>
      prismGeometry(walls.flatMap((wall) => [wallPrism(wall, heightAt), ...merlonPrisms(wall, heightAt)])),
    [walls, heightAt],
  );
  const stone = useInkedMaterial({ color: palette.stone });
  const sketchedMaterial = useInkedMaterial({ color: sketchStyle.color });
  const sketched = useAppStore((state) => state.openLandmark !== null && state.openLandmark !== "walls");
  const material = sketched ? sketchedMaterial : stone;
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return (
    <group name="city-walls">
      <mesh name="city-walls-stone" geometry={geometry} material={material} castShadow receiveShadow />
      <InkEdges name="city-walls-ink" geometry={geometry} />
    </group>
  );
}
