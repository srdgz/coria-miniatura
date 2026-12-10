import { useEffect, useMemo } from "react";
import { allowsVehicles } from "../../domain/city/classify.ts";
import type { Street } from "../../domain/city/schema.ts";
import { draft } from "../../theme/tokens.ts";
import { ribbonGeometry, type HeightAt } from "../geometry/builders.ts";
import { bridgeHeight } from "../geometry/city.ts";

type StreetsProps = { readonly streets: readonly Street[]; readonly heightAt: HeightAt };

const STREET_STEP_M = 2;

export function Streets({ streets, heightAt }: StreetsProps) {
  const [roads, footpaths] = useMemo(() => {
    const surface = (street: Street) => ({
      line: street.line,
      width: street.width,
      heightAt: street.bridge === true ? bridgeHeight(street, heightAt) : heightAt,
    });
    return [
      ribbonGeometry(
        streets.filter((street) => allowsVehicles(street.kind)).map(surface),
        STREET_STEP_M,
        0.3,
      ),
      ribbonGeometry(
        streets.filter((street) => !allowsVehicles(street.kind)).map(surface),
        STREET_STEP_M,
        0.22,
      ),
    ];
  }, [streets, heightAt]);
  useEffect(
    () => () => {
      roads.dispose();
      footpaths.dispose();
    },
    [roads, footpaths],
  );

  return (
    <group name="streets">
      <mesh name="roads" geometry={roads} receiveShadow>
        <meshStandardMaterial color={draft.street} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh name="footpaths" geometry={footpaths} receiveShadow>
        <meshStandardMaterial color={draft.footpath} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}
