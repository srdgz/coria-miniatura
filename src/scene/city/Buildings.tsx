import { useEffect, useMemo } from "react";
import type { Building } from "../../domain/city/schema.ts";
import { inkStyle, palette } from "../../theme/tokens.ts";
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
  const intramuros = useMemo(() => zoneGeometry(buildings, "intramuros", heightAt), [buildings, heightAt]);
  const extramuros = useMemo(() => zoneGeometry(buildings, "extramuros", heightAt), [buildings, heightAt]);
  const material = useInkedMaterial({ vertexColors: true });
  useEffect(
    () => () => {
      intramuros.dispose();
      extramuros.dispose();
    },
    [intramuros, extramuros],
  );

  return (
    <group name="buildings">
      <mesh name="buildings-intramuros" geometry={intramuros} material={material} castShadow receiveShadow />
      <mesh name="buildings-extramuros" geometry={extramuros} material={material} castShadow receiveShadow />
      <InkEdges
        name="buildings-intramuros-ink"
        geometry={intramuros}
        thresholdDeg={inkStyle.roofEdgeThresholdDeg}
      />
      <InkEdges
        name="buildings-extramuros-ink"
        geometry={extramuros}
        thresholdDeg={inkStyle.roofEdgeThresholdDeg}
      />
    </group>
  );
}
