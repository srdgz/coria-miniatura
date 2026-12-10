import { useEffect, useMemo } from "react";
import type { Building } from "../../domain/city/schema.ts";
import { draft } from "../../theme/tokens.ts";
import { prismGeometry, type HeightAt } from "../geometry/builders.ts";
import { buildingPrism } from "../geometry/city.ts";

type BuildingsProps = { readonly buildings: readonly Building[]; readonly heightAt: HeightAt };

function zoneGeometry(buildings: readonly Building[], zone: Building["zone"], heightAt: HeightAt) {
  return prismGeometry(
    buildings
      .filter((building) => building.zone === zone)
      .map((building) => buildingPrism(building, heightAt)),
  );
}

export function Buildings({ buildings, heightAt }: BuildingsProps) {
  const intramuros = useMemo(() => zoneGeometry(buildings, "intramuros", heightAt), [buildings, heightAt]);
  const extramuros = useMemo(() => zoneGeometry(buildings, "extramuros", heightAt), [buildings, heightAt]);
  useEffect(
    () => () => {
      intramuros.dispose();
      extramuros.dispose();
    },
    [intramuros, extramuros],
  );

  return (
    <group name="buildings">
      <mesh name="buildings-intramuros" geometry={intramuros} castShadow receiveShadow>
        <meshStandardMaterial color={draft.building} roughness={1} metalness={0} />
      </mesh>
      <mesh name="buildings-extramuros" geometry={extramuros} castShadow receiveShadow>
        <meshStandardMaterial color={draft.outskirts} roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}
