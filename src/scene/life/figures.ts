import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  SphereGeometry,
  Vector3,
  type ColorRepresentation,
} from "three";

export type Part = {
  readonly geometry: BufferGeometry;
  readonly matrix: Matrix4;
  readonly color: ColorRepresentation;
};

export function mergeParts(parts: readonly Part[]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  for (const part of parts) {
    const flat = part.geometry.toNonIndexed();
    flat.applyMatrix4(part.matrix);
    flat.computeVertexNormals();
    const color = new Color(part.color);
    const position = flat.getAttribute("position");
    const normal = flat.getAttribute("normal");
    for (let index = 0; index < position.count; index += 1) {
      positions.push(position.getX(index), position.getY(index), position.getZ(index));
      normals.push(normal.getX(index), normal.getY(index), normal.getZ(index));
      colors.push(color.r, color.g, color.b);
    }
    flat.dispose();
    part.geometry.dispose();
  }
  const merged = new BufferGeometry();
  merged.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  merged.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  merged.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  merged.computeBoundingSphere();
  return merged;
}

const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export function personGeometry(): BufferGeometry {
  return mergeParts([
    { geometry: new CylinderGeometry(0.2, 0.3, 1.2, 7), matrix: at(0, 0.6, 0), color: "#FFFFFF" },
    { geometry: new SphereGeometry(0.19, 8, 6), matrix: at(0, 1.45, 0), color: "#FFFFFF" },
  ]);
}

export function headGeometry(): BufferGeometry {
  return mergeParts([{ geometry: new SphereGeometry(0.2, 8, 6), matrix: at(0, 1.45, 0), color: "#FFFFFF" }]);
}

const WHEELS: readonly (readonly [number, number])[] = [
  [-0.82, 1.3],
  [0.82, 1.3],
  [-0.82, -1.3],
  [0.82, -1.3],
];

function wheels(ink: ColorRepresentation, lift: number): Part[] {
  return WHEELS.map(([x, z]) => ({
    geometry: new BoxGeometry(0.28, 0.6, 0.7),
    matrix: at(x, lift, z),
    color: ink,
  }));
}

export function carGeometry(ink: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(1.8, 0.7, 4.2), matrix: at(0, 0.62, 0), color: "#FFFFFF" },
    { geometry: new BoxGeometry(1.7, 0.12, 2.3), matrix: at(0, 1.62, -0.2), color: "#FFFFFF" },
    { geometry: new BoxGeometry(1.84, 0.14, 0.2), matrix: at(0, 0.36, 2.06), color: ink },
    { geometry: new BoxGeometry(1.84, 0.14, 0.2), matrix: at(0, 0.36, -2.06), color: ink },
    ...wheels(ink, 0.3),
  ]);
}

export function carGlassGeometry(): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(1.6, 0.6, 2.1), matrix: at(0, 1.27, -0.2), color: "#FFFFFF" },
  ]);
}

export function vanGeometry(ink: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(1.9, 1.9, 4.6), matrix: at(0, 1.3, -0.1), color: "#FFFFFF" },
    { geometry: new BoxGeometry(1.94, 0.14, 0.2), matrix: at(0, 0.4, 2.2), color: ink },
    ...wheels(ink, 0.32),
  ]);
}

export function vanGlassGeometry(): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(1.92, 0.62, 0.9), matrix: at(0, 1.75, 1.55), color: "#FFFFFF" },
    { geometry: new BoxGeometry(1.92, 0.5, 2.6), matrix: at(0, 1.8, -0.5), color: "#FFFFFF" },
  ]);
}

export const LANTERN_M = { post: 3.35, wall: 3.85, wallReach: 0.75 } as const;

export function lampPostGeometry(ink: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new CylinderGeometry(0.16, 0.2, 0.5, 8), matrix: at(0, 0.25, 0), color: ink },
    { geometry: new CylinderGeometry(0.06, 0.09, 2.6, 6), matrix: at(0, 1.8, 0), color: ink },
    { geometry: new CylinderGeometry(0.14, 0.08, 0.16, 6), matrix: at(0, 3.12, 0), color: ink },
    {
      geometry: new ConeGeometry(0.28, 0.3, 4),
      matrix: new Matrix4().makeRotationY(Math.PI / 4).premultiply(at(0, 3.72, 0)),
      color: ink,
    },
  ]);
}

export function lampBracketGeometry(ink: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(0.22, 0.3, 0.06), matrix: at(0, 4.3, 0.03), color: ink },
    { geometry: new BoxGeometry(0.06, 0.06, 0.8), matrix: at(0, 4.35, 0.4), color: ink },
    {
      geometry: new BoxGeometry(0.04, 0.04, 0.55),
      matrix: new Matrix4().makeRotationX(0.75).premultiply(at(0, 4.16, 0.22)),
      color: ink,
    },
    {
      geometry: new CylinderGeometry(0.02, 0.02, 0.2, 4),
      matrix: at(0, 4.24, LANTERN_M.wallReach),
      color: ink,
    },
    {
      geometry: new ConeGeometry(0.26, 0.26, 4),
      matrix: new Matrix4().makeRotationY(Math.PI / 4).premultiply(at(0, 4.12, LANTERN_M.wallReach)),
      color: ink,
    },
  ]);
}

export function lanternGeometry(): BufferGeometry {
  return new CylinderGeometry(0.2, 0.14, 0.46, 4);
}

export function railingGeometry(
  line: readonly (readonly [number, number])[],
  ground: (x: number, z: number) => number,
  ink: ColorRepresentation,
): BufferGeometry {
  const parts: Part[] = [];
  for (let index = 1; index < line.length; index += 1) {
    const [x0, z0] = line[index - 1] as readonly [number, number];
    const [x1, z1] = line[index] as readonly [number, number];
    const length = Math.hypot(x1 - x0, z1 - z0);
    const turn = new Matrix4().makeRotationY(Math.atan2(x1 - x0, z1 - z0));
    const steps = Math.max(1, Math.round(length / 0.14));
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const post = step % 8 === 0;
      parts.push({
        geometry: new BoxGeometry(post ? 0.09 : 0.035, 1.1, post ? 0.09 : 0.035),
        matrix: at(x, ground(x, z) + 0.55, z),
        color: ink,
      });
    }
    const span = length / Math.ceil(steps / 8);
    for (let from = 0; from < length - 0.01; from += span) {
      const t = (from + span / 2) / length;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const base = ground(x, z);
      for (const height of [1.08, 0.12])
        parts.push({
          geometry: new BoxGeometry(0.07, 0.06, span),
          matrix: turn.clone().premultiply(at(x, base + height, z)),
          color: ink,
        });
    }
  }
  return mergeParts(parts);
}

export const SIGNAL_LAMPS_M = { red: 3.25, amber: 2.95, green: 2.65 } as const;

export function signalGeometry(ink: ColorRepresentation, box: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new CylinderGeometry(0.07, 0.09, 3, 6), matrix: at(0, 1.5, 0), color: ink },
    { geometry: new BoxGeometry(0.42, 1.05, 0.34), matrix: at(0, 2.95, 0), color: box },
  ]);
}

export function signalLampGeometry(): BufferGeometry {
  return new BoxGeometry(0.26, 0.24, 0.4);
}

export function storkGeometry(body: ColorRepresentation, beak: ColorRepresentation): BufferGeometry {
  const neck = new Matrix4().makeRotationX(-0.5).premultiply(at(0, 0.25, 0.55));
  const bill = new Matrix4().makeRotationX(Math.PI / 2).premultiply(at(0, 0.48, 1.05));
  return mergeParts([
    { geometry: new SphereGeometry(0.3, 8, 6), matrix: new Matrix4().makeScale(1, 0.85, 1.9), color: body },
    { geometry: new CylinderGeometry(0.07, 0.1, 0.55, 6), matrix: neck, color: body },
    { geometry: new SphereGeometry(0.12, 6, 5), matrix: at(0, 0.48, 0.78), color: body },
    { geometry: new ConeGeometry(0.05, 0.42, 5), matrix: bill, color: beak },
  ]);
}

export function wingGeometry(body: ColorRepresentation, tip: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(0.9, 0.05, 0.55), matrix: at(0.45, 0, 0), color: body },
    { geometry: new BoxGeometry(0.75, 0.05, 0.45), matrix: at(1.27, 0, -0.03), color: tip },
  ]);
}

export function nestGeometry(): BufferGeometry {
  return new CylinderGeometry(0.95, 0.7, 0.5, 9);
}

const CLOUD_BASE = -0.04;
const CLOUD_DETAIL = 2;
const CLOUD_INK = 0.03;
const CLOUD_SQUASH = 0.72;

type Puff = { readonly x: number; readonly y: number; readonly z: number; readonly radius: number };

function cloudPuffs(random: () => number): Puff[] {
  const ring = 6;
  const around = Array.from({ length: ring }, (_, index) => {
    const angle = (index / ring) * Math.PI * 2 + random() * 0.6;
    const reach = 0.2 + random() * 0.12;
    return {
      x: Math.cos(angle) * reach,
      y: random() * 0.05,
      z: Math.sin(angle) * reach * 0.62,
      radius: 0.13 + random() * 0.08,
    };
  });
  const crown = Array.from({ length: 3 }, () => ({
    x: (random() - 0.5) * 0.28,
    y: 0.12 + random() * 0.08,
    z: (random() - 0.5) * 0.14,
    radius: 0.12 + random() * 0.06,
  }));
  return [{ x: 0, y: 0.06, z: 0, radius: 0.24 }, ...around, ...crown];
}

export function cloudGeometry(random: () => number, top: ColorRepresentation, shade: ColorRepresentation) {
  const positions: number[] = [];
  const normals: number[] = [];
  for (const puff of cloudPuffs(random)) {
    const sphere = new IcosahedronGeometry(puff.radius, CLOUD_DETAIL);
    sphere.scale(1, CLOUD_SQUASH, 1);
    sphere.translate(puff.x, puff.y, puff.z);
    const position = sphere.getAttribute("position");
    const squashed = puff.radius * CLOUD_SQUASH;
    for (let index = 0; index < position.count; index += 1) {
      const x = position.getX(index);
      const y = position.getY(index);
      const z = position.getZ(index);
      if (y <= CLOUD_BASE) {
        positions.push(x, CLOUD_BASE, z);
        normals.push(0, -1, 0);
        continue;
      }
      const normal = new Vector3(
        (x - puff.x) / puff.radius ** 2,
        (y - puff.y) / squashed ** 2,
        (z - puff.z) / puff.radius ** 2,
      ).normalize();
      positions.push(x, y, z);
      normals.push(normal.x, normal.y, normal.z);
    }
    sphere.dispose();
  }
  const light = new Color(top);
  const dark = new Color(shade);
  const mixed = new Color();
  const colors: number[] = [];
  const hull: number[] = [];
  for (let index = 0; index < positions.length; index += 3) {
    const up = normals[index + 1] ?? 0;
    const lit = Math.min(1, Math.max(0, (up + 0.35) / 1.1));
    mixed.copy(dark).lerp(light, lit);
    colors.push(mixed.r, mixed.g, mixed.b);
    for (let axis = 0; axis < 3; axis += 1) {
      hull.push((positions[index + axis] ?? 0) + (normals[index + axis] ?? 0) * CLOUD_INK);
    }
  }
  const body = new BufferGeometry();
  body.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  body.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  body.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  body.computeBoundingSphere();
  const outline = new BufferGeometry();
  outline.setAttribute("position", new BufferAttribute(new Float32Array(hull), 3));
  outline.computeBoundingSphere();
  return { body, outline };
}
