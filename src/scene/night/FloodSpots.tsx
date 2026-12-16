import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, type PointsMaterial } from "three";
import { nightStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { nightUniform } from "../materials/hatching.ts";
import { glowTexture } from "../street/glow.ts";

type FloodSpotsProps = {
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly heightAt: HeightAt;
  readonly strength: number;
};

const SPOT_SPACING_M = 9;
const SPOT_OUT_M = 2.5;
const SPOT_LIFT_M = 0.4;

export function FloodSpots({ bounds, heightAt, strength }: FloodSpotsProps) {
  const material = useRef<PointsMaterial>(null);
  const geometry = useMemo(() => {
    const minX = bounds.minX - SPOT_OUT_M;
    const maxX = bounds.maxX + SPOT_OUT_M;
    const minZ = bounds.minZ - SPOT_OUT_M;
    const maxZ = bounds.maxZ + SPOT_OUT_M;
    const corners: (readonly [number, number])[] = [
      [minX, minZ],
      [maxX, minZ],
      [maxX, maxZ],
      [minX, maxZ],
    ];
    const positions: number[] = [];
    corners.forEach(([x0, z0], index) => {
      const [x1, z1] = corners[(index + 1) % corners.length] as readonly [number, number];
      const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / SPOT_SPACING_M));
      for (let step = 0; step < steps; step += 1) {
        const x = x0 + ((x1 - x0) * step) / steps;
        const z = z0 + ((z1 - z0) * step) / steps;
        positions.push(x, heightAt(x, z) + SPOT_LIFT_M, z);
      }
    });
    const built = new BufferGeometry();
    built.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    return built;
  }, [bounds, heightAt]);
  const texture = useMemo(() => glowTexture(), []);
  useEffect(
    () => () => {
      geometry.dispose();
      texture.dispose();
    },
    [geometry, texture],
  );
  useFrame(() => {
    const current = material.current;
    if (current === null) return;
    current.opacity = nightUniform.value * strength;
    current.visible = nightUniform.value > 0.01;
  });
  return (
    <points name="flood-spots" geometry={geometry} renderOrder={2}>
      <pointsMaterial
        ref={material}
        color={nightStyle.floodSpots}
        map={texture}
        size={nightStyle.lampSizePx * 1.4}
        sizeAttenuation={false}
        transparent
        opacity={0}
        depthWrite={false}
        blending={AdditiveBlending}
        visible={false}
      />
    </points>
  );
}
