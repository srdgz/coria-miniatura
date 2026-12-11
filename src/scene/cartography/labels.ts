import { BufferAttribute, BufferGeometry } from "three";
import type { LabelRun } from "../../domain/city/labels.ts";
import type { Vec2 } from "../../domain/geo/polygon.ts";
import type { HeightAt } from "../geometry/builders.ts";

export type AtlasRect = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type LabelCanvas = Pick<
  CanvasRenderingContext2D,
  | "font"
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineJoin"
  | "textBaseline"
  | "textAlign"
  | "fillText"
  | "strokeText"
>;

export function layoutAtlas(
  widths: readonly number[],
  atlasWidth: number,
  rowHeight: number,
  gap: number,
): {
  rects: AtlasRect[];
  height: number;
} {
  const rects: AtlasRect[] = [];
  let x = gap;
  let y = gap;
  for (const width of widths) {
    if (x + width + gap > atlasWidth && x > gap) {
      x = gap;
      y += rowHeight + gap;
    }
    rects.push({ x, y, width, height: rowHeight });
    x += width + gap;
  }
  return { rects, height: y + rowHeight + gap };
}

export function paintLabels(
  canvas: LabelCanvas,
  names: readonly string[],
  rects: readonly AtlasRect[],
  style: { readonly font: string; readonly ink: string; readonly halo: string; readonly haloPx: number },
): void {
  canvas.font = style.font;
  canvas.textBaseline = "middle";
  canvas.textAlign = "left";
  canvas.lineJoin = "round";
  canvas.lineWidth = style.haloPx;
  canvas.strokeStyle = style.halo;
  canvas.fillStyle = style.ink;
  names.forEach((name, index) => {
    const rect = rects[index] as AtlasRect;
    const middle = rect.y + rect.height / 2;
    canvas.strokeText(name, rect.x, middle);
    canvas.fillText(name, rect.x, middle);
  });
}

function densifyRun(line: readonly Vec2[], step: number): { point: Vec2; along: number }[] {
  const result: { point: Vec2; along: number }[] = [{ point: line[0] as Vec2, along: 0 }];
  let walked = 0;
  for (let index = 1; index < line.length; index += 1) {
    const [ax, az] = line[index - 1] as Vec2;
    const [bx, bz] = line[index] as Vec2;
    const length = Math.hypot(bx - ax, bz - az);
    const pieces = Math.max(1, Math.ceil(length / step));
    for (let piece = 1; piece <= pieces; piece += 1) {
      const t = piece / pieces;
      result.push({ point: [ax + (bx - ax) * t, az + (bz - az) * t], along: walked + length * t });
    }
    walked += length;
  }
  return result;
}

export function labelGeometry(
  runs: readonly LabelRun[],
  rects: readonly AtlasRect[],
  atlas: { readonly width: number; readonly height: number },
  options: {
    readonly height: number;
    readonly lift: number;
    readonly step: number;
    readonly heightAt: HeightAt;
  },
): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  runs.forEach((run, runIndex) => {
    const rect = rects[runIndex] as AtlasRect;
    const samples = densifyRun(run.line, options.step);
    const total = samples.at(-1)?.along ?? 1;
    const half = options.height / 2;
    const offset = positions.length / 3;
    samples.forEach(({ point, along }, index) => {
      const previous = samples[Math.max(0, index - 1)]?.point ?? point;
      const next = samples[Math.min(samples.length - 1, index + 1)]?.point ?? point;
      const dx = next[0] - previous[0];
      const dz = next[1] - previous[1];
      const length = Math.hypot(dx, dz) || 1;
      const up: Vec2 = [dz / length, -dx / length];
      const u = (rect.x + (rect.width * along) / total) / atlas.width;
      for (const [side, v] of [
        [1, 1 - rect.y / atlas.height],
        [-1, 1 - (rect.y + rect.height) / atlas.height],
      ] as const) {
        const x = point[0] + up[0] * half * side;
        const z = point[1] + up[1] * half * side;
        positions.push(x, options.heightAt(x, z) + options.lift, z);
        uvs.push(u, v);
      }
      if (index > 0) {
        const a = offset + (index - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  return geometry;
}
