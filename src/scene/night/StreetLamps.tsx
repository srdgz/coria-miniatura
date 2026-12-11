import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, type PointsMaterial } from "three";
import { lampSpots } from "../../domain/city/lamps.ts";
import type { Street } from "../../domain/city/schema.ts";
import { nightStyle } from "../../theme/tokens.ts";
import type { HeightAt } from "../geometry/builders.ts";
import { nightUniform } from "../materials/hatching.ts";

type StreetLampsProps = { readonly streets: readonly Street[]; readonly heightAt: HeightAt };

const GLOW_PX = 64;
const LIT_KINDS: ReadonlySet<Street["kind"]> = new Set([
  "primary",
  "secondary",
  "residential",
  "living",
  "pedestrian",
]);

function glowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = GLOW_PX;
  canvas.height = GLOW_PX;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("No 2D canvas");
  const half = GLOW_PX / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.18, "rgba(255, 255, 255, 0.95)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.25)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_PX, GLOW_PX);
  return new CanvasTexture(canvas);
}

export function StreetLamps({ streets, heightAt }: StreetLampsProps) {
  const material = useRef<PointsMaterial>(null);
  const geometry = useMemo(() => {
    const lit = streets.filter((street) => LIT_KINDS.has(street.kind) && street.bridge !== true);
    const spots = lampSpots(
      lit.map((street) => street.line),
      nightStyle.lampSpacingM,
    );
    const positions = new Float32Array(spots.length * 3);
    spots.forEach(([x, z], index) => {
      positions.set([x, heightAt(x, z) + nightStyle.lampHeightM, z], index * 3);
    });
    const built = new BufferGeometry();
    built.setAttribute("position", new BufferAttribute(positions, 3));
    return built;
  }, [streets, heightAt]);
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
    current.opacity = nightUniform.value;
    current.visible = nightUniform.value > 0.01;
  });

  return (
    <points name="street-lamps" geometry={geometry} renderOrder={2}>
      <pointsMaterial
        ref={material}
        color={nightStyle.lamp}
        map={texture}
        size={nightStyle.lampSizePx}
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
