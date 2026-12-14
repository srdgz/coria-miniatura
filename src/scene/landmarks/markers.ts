import type { Category, Landmark, LandmarkId } from "../../domain/landmarks/catalogue.ts";
import { modelTop, type LandmarkModel } from "../../domain/landmarks/shapes.ts";
import type { PaintCanvas } from "../cartography/canvasTexture.ts";
import type { HeightAt } from "../geometry/builders.ts";

export type LandmarkEntry = { readonly landmark: Landmark; readonly model: LandmarkModel };

export type MarkerPlacement = {
  readonly id: LandmarkId;
  readonly number: number;
  readonly category: Category;
  readonly position: readonly [number, number, number];
  readonly foot: readonly [number, number, number];
};

export function markerPlacements(
  entries: readonly LandmarkEntry[],
  heightAt: HeightAt,
  lift: number,
): MarkerPlacement[] {
  return entries.map(({ landmark, model }, index) => {
    const [x, z] = landmark.anchor;
    const top = Math.max(modelTop(model), heightAt(x, z));
    return {
      id: landmark.id,
      number: index + 1,
      category: landmark.category,
      position: [x, top + lift, z],
      foot: [x, top, z],
    };
  });
}

export function markerScale(sizePx: number, viewportPx: number, fovDeg: number): number {
  return (sizePx / viewportPx) * 2 * Math.tan((fovDeg * Math.PI) / 360);
}

export type MarkerStyle = {
  readonly ink: string;
  readonly paper: string;
  readonly rubric: string;
  readonly family: string;
};

export function paintGroup(canvas: PaintCanvas, size: number, label: string, style: MarkerStyle) {
  const middle = size / 2;
  const radius = size * 0.33;
  const shift = size * 0.1;
  canvas.clearRect(0, 0, size, size);
  canvas.strokeStyle = style.ink;
  canvas.lineWidth = size * 0.035;
  for (const offset of [shift, 0, -shift]) {
    canvas.fillStyle = offset === -shift ? style.ink : style.paper;
    canvas.beginPath();
    canvas.arc(middle - offset, middle + offset, radius, 0, Math.PI * 2);
    canvas.fill();
    canvas.stroke();
  }
  canvas.fillStyle = style.paper;
  canvas.font = `500 ${String(Math.round(size * 0.3))}px ${style.family}`;
  canvas.textAlign = "center";
  canvas.textBaseline = "middle";
  canvas.fillText(label, middle + shift, middle - shift + size * 0.02);
}

export function paintMarker(canvas: PaintCanvas, size: number, label: string, style: MarkerStyle) {
  const middle = size / 2;
  canvas.clearRect(0, 0, size, size);
  canvas.fillStyle = style.paper;
  canvas.beginPath();
  canvas.arc(middle, middle, size * 0.46, 0, Math.PI * 2);
  canvas.fill();
  canvas.strokeStyle = style.ink;
  for (const [radius, width] of [
    [0.44, 0.045],
    [0.36, 0.025],
  ] as const) {
    canvas.lineWidth = size * width;
    canvas.beginPath();
    canvas.arc(middle, middle, size * radius, 0, Math.PI * 2);
    canvas.stroke();
  }
  canvas.fillStyle = style.rubric;
  canvas.font = `${String(Math.round(size * 0.42))}px ${style.family}`;
  canvas.textAlign = "center";
  canvas.textBaseline = "middle";
  canvas.fillText(label, middle, middle + size * 0.03);
}
