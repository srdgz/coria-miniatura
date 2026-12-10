import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Bounds, Ring } from "../../domain/geo/polygon.ts";

export type GroundCanvas = Pick<
  CanvasRenderingContext2D,
  "fillStyle" | "fillRect" | "beginPath" | "moveTo" | "lineTo" | "closePath" | "fill"
>;

export type GroundLayers = { readonly green: readonly Ring[]; readonly water: readonly Ring[] };

export type GroundColors = { readonly paper: string; readonly green: string; readonly water: string };

export const GROUND_TEXTURE_MAX_PX = 2048;

export function textureSize(rect: Bounds): { width: number; height: number } {
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  const scale = GROUND_TEXTURE_MAX_PX / Math.max(width, depth);
  return { width: Math.round(width * scale), height: Math.round(depth * scale) };
}

export function paintGround(
  canvas: GroundCanvas,
  rect: Bounds,
  size: { width: number; height: number },
  layers: GroundLayers,
  colors: GroundColors,
): void {
  const toPixel = (x: number, z: number): [number, number] => [
    ((x - rect.minX) / (rect.maxX - rect.minX)) * size.width,
    ((z - rect.minZ) / (rect.maxZ - rect.minZ)) * size.height,
  ];
  canvas.fillStyle = colors.paper;
  canvas.fillRect(0, 0, size.width, size.height);
  const paint = (rings: readonly Ring[], color: string) => {
    canvas.fillStyle = color;
    for (const ring of rings) {
      canvas.beginPath();
      ring.forEach(([x, z], index) => {
        const [px, py] = toPixel(x, z);
        if (index === 0) canvas.moveTo(px, py);
        else canvas.lineTo(px, py);
      });
      canvas.closePath();
      canvas.fill();
    }
  };
  paint(layers.green, colors.green);
  paint(layers.water, colors.water);
}

export function useGroundTexture(rect: Bounds, layers: GroundLayers, colors: GroundColors): CanvasTexture {
  const texture = useMemo(() => {
    const size = textureSize(rect);
    const element = document.createElement("canvas");
    element.width = size.width;
    element.height = size.height;
    const context = element.getContext("2d");
    if (context === null) throw new Error("No 2D canvas to paint the ground");
    paintGround(context, rect, size, layers, colors);
    const result = new CanvasTexture(element);
    result.colorSpace = SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, [rect, layers, colors]);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );
  return texture;
}
