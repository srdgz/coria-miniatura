import { useEffect, useMemo } from "react";
import type { Street } from "../../domain/city/schema.ts";
import { palette } from "../../theme/tokens.ts";
import { prismGeometry, type HeightAt } from "../geometry/builders.ts";
import { bridgePrisms } from "../geometry/city.ts";
import { InkEdges } from "../materials/InkEdges.tsx";
import { useInkedMaterial } from "../materials/useInkedMaterial.ts";

type BridgesProps = { readonly streets: readonly Street[]; readonly heightAt: HeightAt };

export function Bridges({ streets, heightAt }: BridgesProps) {
  const geometry = useMemo(
    () =>
      prismGeometry(
        streets
          .filter((street) => street.bridge === true)
          .flatMap((street) => bridgePrisms(street, heightAt)),
      ),
    [streets, heightAt],
  );
  const material = useInkedMaterial({ color: palette.stone });
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );

  return (
    <group name="bridges">
      <mesh name="bridges-stone" geometry={geometry} material={material} castShadow receiveShadow />
      <InkEdges name="bridges-ink" geometry={geometry} />
    </group>
  );
}
