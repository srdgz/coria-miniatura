import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  Vector3,
  type ColorRepresentation,
} from "three";
import { densify, distance, type Vec2 } from "../../domain/geo/polygon.ts";
import { towardArena, type Run, type TalanqueraStyle } from "../../domain/fiesta/talanqueras.ts";
import { mergeParts, type Part } from "../life/figures.ts";

const UP = new Vector3(0, 1, 0);

const place = (x: number, y: number, z: number, turn = 0, tilt = 0) =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion()
      .setFromAxisAngle(UP, turn)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt)),
    new Vector3(1, 1, 1),
  );

const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export type TalanqueraColors = {
  readonly bars: ColorRepresentation;
  readonly panel: ColorRepresentation;
  readonly seat: ColorRepresentation;
};

export function talanqueraGeometry(
  { line, arena, bare }: Run,
  ground: (x: number, z: number) => number,
  style: TalanqueraStyle,
  colors: TalanqueraColors,
): BufferGeometry {
  const parts: Part[] = [];
  const box = (w: number, h: number, d: number, matrix: Matrix4, color: ColorRepresentation) =>
    parts.push({ geometry: new BoxGeometry(w, h, d), matrix, color });
  for (let index = 1; index < line.length; index += 1) {
    const a = line[index - 1] as Vec2;
    const b = line[index] as Vec2;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length === 0) continue;
    const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const [nx, nz] = towardArena(a, b, arena);
    const bars = Math.max(1, Math.round(length / 0.2));
    for (let bar = 0; bar < bars; bar += 1) {
      const t = (bar + 0.5) / bars;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      box(0.05, style.barsM, 0.05, at(x, ground(x, z) + style.barsM / 2, z), colors.bars);
    }
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const base = ground(mx, mz);
    for (const height of [0.12, style.barsM / 2, style.barsM])
      box(0.07, 0.07, length, place(mx, base + height, mz, turn), colors.bars);
    const panelTop = style.barsM - 0.06;
    box(
      0.03,
      style.panelM,
      length,
      place(mx + nx * 0.05, base + panelTop - style.panelM / 2, mz + nz * 0.05, turn),
      colors.panel,
    );
    for (let row = 0; row < (bare === true ? 0 : style.rows); row += 1) {
      const back = style.firstRowM + row * style.rowDepthM;
      const seatAt = style.barsM + row * style.rowRiseM;
      const x = mx - nx * back;
      const z = mz - nz * back;
      box(0.36, 0.07, length, place(x, base + seatAt, z, turn), colors.seat);
      box(0.06, seatAt, 0.06, at(x - nx * 0.15, base + seatAt / 2, z - nz * 0.15), colors.bars);
    }
  }
  return mergeParts(parts);
}

export type FenceStyle = {
  readonly panelM: number;
  readonly heightM: number;
  readonly rails: readonly number[];
  readonly railM: number;
  readonly postM: number;
  readonly color: ColorRepresentation;
};

export function fenceGeometry(
  lines: readonly (readonly Vec2[])[],
  ground: (x: number, z: number) => number,
  { panelM, heightM, rails, railM, postM, color }: FenceStyle,
): BufferGeometry {
  const parts: Part[] = [];
  const post = ([x, z]: Vec2, width: number, turn: number) =>
    parts.push({
      geometry: new BoxGeometry(width, heightM, width),
      matrix: place(x, ground(x, z) + heightM / 2, z, turn),
      color,
    });
  for (const line of lines) {
    const posts = densify(line, panelM);
    posts.slice(1).forEach((b, index) => {
      const a = posts[index] as Vec2;
      const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const low = ground(...a);
      const high = ground(...b);
      const flat = distance(a, b);
      const middle: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (index === 0) post(a, postM, turn);
      post(b, postM, turn);
      post(middle, postM / 2, turn);
      for (const height of rails)
        parts.push({
          geometry: new BoxGeometry(postM / 2, railM, Math.hypot(flat, high - low)),
          matrix: place(middle[0], (low + high) / 2 + height, middle[1], turn, -Math.atan2(high - low, flat)),
          color,
        });
    });
  }
  return mergeParts(parts);
}

export function scarfGeometry(size: number): BufferGeometry {
  const geometry = new BufferGeometry();
  const half = size / 2;
  const positions = new Float32Array([-half, 0, 0, half, 0, 0, 0, -size * 0.9, 0]);
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  return geometry;
}

export function ropeGeometry(): BufferGeometry {
  return new BoxGeometry(1, 0.03, 0.03);
}

function legs(color: ColorRepresentation, width: number, length: number, height: number): Part[] {
  return [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].map(([side, end]) => ({
    geometry: new BoxGeometry(0.16, height, 0.18),
    matrix: at(((side as number) * width) / 2, height / 2, ((end as number) * length) / 2),
    color,
  }));
}

export function bullGeometry(body: ColorRepresentation, horn: ColorRepresentation): BufferGeometry {
  return mergeParts([
    ...legs(body, 0.62, 1.5, 0.75),
    { geometry: new BoxGeometry(0.85, 0.9, 2.1), matrix: at(0, 1.15, 0), color: body },
    { geometry: new BoxGeometry(0.9, 0.5, 0.7), matrix: at(0, 1.55, 0.65), color: body },
    { geometry: new BoxGeometry(0.52, 0.55, 0.65), matrix: at(0, 1.2, 1.35), color: body },
    {
      geometry: new ConeGeometry(0.06, 0.55, 5),
      matrix: place(-0.42, 1.55, 1.3, 0, 0).multiply(new Matrix4().makeRotationZ(0.9)),
      color: horn,
    },
    {
      geometry: new ConeGeometry(0.06, 0.55, 5),
      matrix: place(0.42, 1.55, 1.3, 0, 0).multiply(new Matrix4().makeRotationZ(-0.9)),
      color: horn,
    },
  ]);
}

export function steerGeometry(
  coat: ColorRepresentation,
  patch: ColorRepresentation,
  bell: ColorRepresentation,
): BufferGeometry {
  return mergeParts([
    ...legs(patch, 0.7, 1.7, 0.85),
    { geometry: new BoxGeometry(0.95, 1, 2.4), matrix: at(0, 1.3, 0), color: coat },
    { geometry: new BoxGeometry(1, 0.7, 0.8), matrix: at(0, 1.32, -0.5), color: patch },
    { geometry: new BoxGeometry(0.98, 0.6, 0.5), matrix: at(0, 1.4, 0.8), color: patch },
    { geometry: new BoxGeometry(0.55, 0.6, 0.7), matrix: at(0, 1.4, 1.5), color: coat },
    { geometry: new CylinderGeometry(0.12, 0.17, 0.3, 6), matrix: at(0, 0.95, 1.4), color: bell },
  ]);
}

export function trimGeometry(): BufferGeometry {
  return mergeParts([
    { geometry: new CylinderGeometry(0.22, 0.22, 0.12, 7), matrix: at(0, 1.16, 0), color: "#FFFFFF" },
    { geometry: new CylinderGeometry(0.265, 0.27, 0.14, 7), matrix: at(0, 0.62, 0), color: "#FFFFFF" },
    { geometry: new ConeGeometry(0.1, 0.28, 4), matrix: place(0, 1.0, -0.22, 0, Math.PI), color: "#FFFFFF" },
  ]);
}

export function torilGeometry(
  width: number,
  wood: ColorRepresentation,
  iron: ColorRepresentation,
): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(0.35, 3, 0.35), matrix: at(-width / 2, 1.5, 0), color: iron },
    { geometry: new BoxGeometry(0.35, 3, 0.35), matrix: at(width / 2, 1.5, 0), color: iron },
    { geometry: new BoxGeometry(width + 0.35, 0.3, 0.4), matrix: at(0, 3, 0), color: iron },
    { geometry: new BoxGeometry(width / 2 - 0.1, 2.5, 0.12), matrix: at(-width / 4, 1.3, 0), color: wood },
    { geometry: new BoxGeometry(width / 2 - 0.1, 2.5, 0.12), matrix: at(width / 4, 1.3, 0), color: wood },
  ]);
}

export function bonfireGeometry(logs: ColorRepresentation): BufferGeometry {
  const parts: Part[] = Array.from({ length: 9 }, (_, index) => ({
    geometry: new CylinderGeometry(0.14, 0.18, 3.4, 6),
    matrix: place(0, 1.3, 0, (index / 9) * Math.PI * 2, 0.45).multiply(
      new Matrix4().makeTranslation(0, 0, 0),
    ),
    color: logs,
  }));
  return mergeParts(parts);
}

export function flameGeometry(): BufferGeometry {
  return new ConeGeometry(1.2, 3.2, 7).translate(0, 1.6, 0);
}
