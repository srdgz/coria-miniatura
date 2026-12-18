import { useEffect, useMemo } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshBasicMaterial } from "three";
import type { Spot } from "../../domain/life/sidewalks.ts";
import { cartographyStyle, lifeStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";

type ZebrasProps = { readonly spots: readonly Spot[]; readonly heightAt: HeightAt };

const STRIPE = { widthM: 0.5, everyM: 1, lengthM: 3 } as const;

function stripesGeometry(spots: readonly Spot[], heightAt: HeightAt): BufferGeometry {
  const positions: number[] = [];
  for (const { centre, unit, width } of spots) {
    const across: readonly [number, number] = [-unit[1], unit[0]];
    const count = Math.floor(width / STRIPE.everyM);
    for (let stripe = 0; stripe < count; stripe += 1) {
      const offset = (stripe - (count - 1) / 2) * STRIPE.everyM;
      const corners = [
        [offset - STRIPE.widthM / 2, -STRIPE.lengthM / 2],
        [offset + STRIPE.widthM / 2, -STRIPE.lengthM / 2],
        [offset + STRIPE.widthM / 2, STRIPE.lengthM / 2],
        [offset - STRIPE.widthM / 2, STRIPE.lengthM / 2],
      ].map(([side, along]) => {
        const x = centre[0] + across[0] * (side as number) + unit[0] * (along as number);
        const z = centre[1] + across[1] * (side as number) + unit[1] * (along as number);
        return [x, heightAt(x, z) + cartographyStyle.labelLiftM, z] as const;
      });
      for (const index of [0, 2, 1, 0, 3, 2]) positions.push(...(corners[index] as readonly number[]));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return geometry;
}

export function Zebras({ spots, heightAt }: ZebrasProps) {
  const geometry = useMemo(() => stripesGeometry(spots, heightAt), [spots, heightAt]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: lifeStyle.outline,
        transparent: true,
        opacity: lifeStyle.zebraOpacity,
        depthWrite: false,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh name="zebras" geometry={geometry} material={material} renderOrder={1} raycast={() => null} />;
}
