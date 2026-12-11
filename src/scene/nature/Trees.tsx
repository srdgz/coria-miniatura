import { useEffect, useMemo } from "react";
import { treeSpots } from "../../domain/city/trees.ts";
import type { CityData } from "../../domain/city/schema.ts";
import { inkStyle, treeStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";
import { buildTrees } from "./treeMeshes.ts";

type TreesProps = {
  readonly nature: CityData["nature"];
  readonly heightAt: HeightAt;
  readonly keep?: (point: readonly [number, number]) => boolean;
};

const SHAPE = {
  radius: treeStyle.radiusM,
  trunk: treeStyle.trunkM,
  outlineScale: treeStyle.outlineScale,
  outline: treeStyle.outlineM,
};

export function Trees({ nature, heightAt, keep }: TreesProps) {
  const crown = useInkedMaterial({ color: treeStyle.crown });
  const spots = useMemo(() => {
    const all = treeSpots(nature);
    return keep === undefined ? all : all.filter((spot) => keep([spot.x, spot.z]));
  }, [nature, keep]);
  const meshes = useMemo(
    () => buildTrees(spots, heightAt, SHAPE, { crown, ink: inkStyle.color }),
    [spots, heightAt, crown],
  );
  useEffect(
    () => () => {
      meshes.dispose();
    },
    [meshes],
  );

  return (
    <group name="trees">
      <primitive object={meshes.trunks} />
      <primitive object={meshes.outlines} />
      <primitive object={meshes.crowns} />
    </group>
  );
}
