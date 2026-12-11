import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Disc } from "../../domain/model/area.ts";
import { baseShadowStyle } from "../../theme/tokens.ts";

type BaseShadowProps = { readonly disc: Disc; readonly level: number };

const TEXTURE_PX = 256;

function shadowTexture(color: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_PX;
  canvas.height = TEXTURE_PX;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("No 2D canvas");
  const half = TEXTURE_PX / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, TEXTURE_PX, TEXTURE_PX);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function BaseShadow({ disc, level }: BaseShadowProps) {
  const texture = useMemo(() => shadowTexture(baseShadowStyle.color), []);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );
  const size = disc.radius * 2 * baseShadowStyle.scale;

  return (
    <mesh
      name="base-shadow"
      position={[
        disc.centerX + baseShadowStyle.offset[0],
        level - baseShadowStyle.drop,
        disc.centerZ + baseShadowStyle.offset[1],
      ]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={-1}
    >
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} transparent opacity={baseShadowStyle.opacity} depthWrite={false} />
    </mesh>
  );
}
