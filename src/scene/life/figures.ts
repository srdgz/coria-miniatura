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

export function carGeometry(glass: ColorRepresentation): BufferGeometry {
  return mergeParts([
    { geometry: new BoxGeometry(1.8, 0.85, 4.2), matrix: at(0, 0.62, 0), color: "#FFFFFF" },
    { geometry: new BoxGeometry(1.6, 0.62, 2.2), matrix: at(0, 1.35, -0.3), color: glass },
  ]);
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
