import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Bounds, Line, Ring } from "../../domain/geo/polygon.ts";

export type GroundCanvas = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineCap"
  | "lineJoin"
  | "globalAlpha"
  | "filter"
  | "fillRect"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "closePath"
  | "fill"
  | "stroke"
  | "setLineDash"
>;

export type GroundStreet = { readonly line: Line; readonly width: number; readonly path: boolean };

export type GroundLayers = {
  readonly green: readonly Ring[];
  readonly water: readonly Ring[];
  readonly streets: readonly GroundStreet[];
};

export type GroundStyle = {
  readonly paper: string;
  readonly ink: string;
  readonly green: string;
  readonly greenEdge: string;
  readonly water: string;
  readonly waterEdge: string;
  readonly washOpacity: number;
  readonly washEdgeOpacity: number;
  readonly washEdgePx: number;
  readonly washBlurPx: number;
  readonly casingPx: number;
  readonly casingOpacity: number;
  readonly pathWidthPx: number;
  readonly pathDashPx: readonly number[];
};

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
  style: GroundStyle,
): void {
  const pixelsPerMetre = size.width / (rect.maxX - rect.minX);
  const trace = (points: Line, closed: boolean) => {
    canvas.beginPath();
    points.forEach(([x, z], index) => {
      const px = (x - rect.minX) * pixelsPerMetre;
      const py = (z - rect.minZ) * pixelsPerMetre;
      if (index === 0) canvas.moveTo(px, py);
      else canvas.lineTo(px, py);
    });
    if (closed) canvas.closePath();
  };

  canvas.globalAlpha = 1;
  canvas.filter = "none";
  canvas.setLineDash([]);
  canvas.lineCap = "round";
  canvas.lineJoin = "round";
  canvas.fillStyle = style.paper;
  canvas.fillRect(0, 0, size.width, size.height);

  const wash = (rings: readonly Ring[], fill: string, edge: string) => {
    canvas.globalAlpha = style.washOpacity;
    canvas.fillStyle = fill;
    for (const ring of rings) {
      trace(ring, true);
      canvas.fill();
    }
    canvas.globalAlpha = style.washEdgeOpacity;
    canvas.filter = `blur(${String(style.washBlurPx)}px)`;
    canvas.strokeStyle = edge;
    canvas.lineWidth = style.washEdgePx;
    for (const ring of rings) {
      trace(ring, true);
      canvas.stroke();
    }
    canvas.globalAlpha = 1;
    canvas.filter = "none";
  };
  wash(layers.green, style.green, style.greenEdge);
  wash(layers.water, style.water, style.waterEdge);

  const roads = layers.streets.filter((street) => !street.path);
  canvas.strokeStyle = style.ink;
  canvas.globalAlpha = style.casingOpacity;
  for (const street of roads) {
    canvas.lineWidth = street.width * pixelsPerMetre + style.casingPx * 2;
    trace(street.line, false);
    canvas.stroke();
  }
  canvas.globalAlpha = 1;
  canvas.strokeStyle = style.paper;
  for (const street of roads) {
    canvas.lineWidth = street.width * pixelsPerMetre;
    trace(street.line, false);
    canvas.stroke();
  }

  canvas.strokeStyle = style.ink;
  canvas.lineWidth = style.pathWidthPx;
  canvas.setLineDash(style.pathDashPx);
  for (const street of layers.streets.filter((item) => item.path)) {
    trace(street.line, false);
    canvas.stroke();
  }
  canvas.setLineDash([]);
}

export function useGroundTexture(rect: Bounds, layers: GroundLayers, style: GroundStyle): CanvasTexture {
  const texture = useMemo(() => {
    const size = textureSize(rect);
    const element = document.createElement("canvas");
    element.width = size.width;
    element.height = size.height;
    const context = element.getContext("2d");
    if (context === null) throw new Error("No 2D canvas to paint the ground");
    paintGround(context, rect, size, layers, style);
    const result = new CanvasTexture(element);
    result.colorSpace = SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, [rect, layers, style]);
  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );
  return texture;
}
