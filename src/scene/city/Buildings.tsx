import { useEffect, useMemo } from "react";
import type { Building } from "../../domain/city/schema.ts";
import { useThree } from "@react-three/fiber";
import type { Material } from "three";
import { exposeTestHook } from "../../platform/test-hooks.ts";
import { useAppStore } from "../../state/store.ts";
import { inkStyle, palette, sketchStyle } from "../../theme/tokens.ts";
import { prismGeometry, type HeightAt } from "../geometry/builders.ts";
import { buildingPrism } from "../geometry/city.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type BuildingsProps = { readonly buildings: readonly Building[]; readonly heightAt: HeightAt };

const COLORS = { wall: palette.facade, roof: palette.roofWash };

function zoneGeometry(buildings: readonly Building[], zone: Building["zone"], heightAt: HeightAt) {
  return prismGeometry(
    buildings
      .filter((building) => building.zone === zone)
      .map((building) => buildingPrism(building, heightAt)),
    COLORS,
  );
}

export function Buildings({ buildings, heightAt }: BuildingsProps) {
  const washed = useInkedMaterial({ vertexColors: true });
  const sketchedMaterial = useInkedMaterial({ color: sketchStyle.color });
  const sketched = useAppStore((state) => state.openLandmark !== null);
  const material = sketched ? sketchedMaterial : washed;
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    exposeTestHook("sketchedCity", () => scene.getObjectByName("buildings")?.userData.sketched === true);
  }, [scene]);

  return (
    <group name="buildings" userData={{ sketched }}>
      <Zone zone="intramuros" buildings={buildings} heightAt={heightAt} material={material} />
      <Zone zone="extramuros" buildings={buildings} heightAt={heightAt} material={material} />
    </group>
  );
}

type ZoneProps = BuildingsProps & { readonly zone: Building["zone"]; readonly material: Material };

function Zone({ zone, buildings, heightAt, material }: ZoneProps) {
  const geometry = useMemo(() => zoneGeometry(buildings, zone, heightAt), [buildings, zone, heightAt]);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return (
    <>
      <mesh name={`buildings-${zone}`} geometry={geometry} material={material} castShadow receiveShadow />
      <InkEdges
        name={`buildings-${zone}-ink`}
        geometry={geometry}
        thresholdDeg={inkStyle.roofEdgeThresholdDeg}
      />
    </>
  );
}
