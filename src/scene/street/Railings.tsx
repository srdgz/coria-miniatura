import { useEffect, useMemo } from "react";
import { MeshBasicMaterial } from "three";
import { viewpointRailings } from "../../domain/city/railings.ts";
import type { Wall } from "../../domain/city/schema.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import { nightStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { railingGeometry } from "../life/figures.ts";
import { nightTint } from "../life/tint.ts";
import { useFrame } from "@react-three/fiber";

type RailingsProps = {
  readonly viewpoints: readonly Vec2[];
  readonly walls: readonly Wall[];
  readonly heightAt: HeightAt;
};

export function Railings({ viewpoints, walls, heightAt }: RailingsProps) {
  const geometries = useMemo(
    () =>
      viewpointRailings(viewpoints, walls).map((line) =>
        railingGeometry(line, heightAt, nightStyle.lampIron),
      ),
    [viewpoints, walls, heightAt],
  );
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []);
  useEffect(
    () => () => {
      for (const geometry of geometries) geometry.dispose();
    },
    [geometries],
  );
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  useFrame(() => {
    nightTint(material.color);
  });

  return (
    <group name="railings">
      {geometries.map((geometry, index) => (
        <mesh key={index} geometry={geometry} material={material} raycast={() => null} />
      ))}
    </group>
  );
}
