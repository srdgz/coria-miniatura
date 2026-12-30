import { BufferAttribute, BufferGeometry, MathUtils } from "three";

const PRECISION = 10_000;

function weld(rounded: Int32Array): Int32Array {
  const count = rounded.length / 3;
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(count * 2 + 1))).fill(-1);
  const mask = slots.length - 1;
  const same = new Int32Array(count);
  for (let vertex = 0; vertex < count; vertex += 1) {
    const x = rounded[vertex * 3] as number;
    const y = rounded[vertex * 3 + 1] as number;
    const z = rounded[vertex * 3 + 2] as number;
    let slot = (Math.imul(x, 73_856_093) ^ Math.imul(y, 19_349_663) ^ Math.imul(z, 83_492_791)) & mask;
    for (;;) {
      const other = slots[slot] as number;
      if (other < 0) {
        slots[slot] = vertex;
        same[vertex] = vertex;
        break;
      }
      if (rounded[other * 3] === x && rounded[other * 3 + 1] === y && rounded[other * 3 + 2] === z) {
        same[vertex] = other;
        break;
      }
      slot = (slot + 1) & mask;
    }
  }
  return same;
}

function faceNormals(positions: ArrayLike<number>): Float64Array {
  const normals = new Float64Array(positions.length / 3);
  const read = (index: number) => positions[index] as number;
  for (let at = 0; at < positions.length; at += 9) {
    const bx = read(at + 3);
    const by = read(at + 4);
    const bz = read(at + 5);
    const ux = read(at + 6) - bx;
    const uy = read(at + 7) - by;
    const uz = read(at + 8) - bz;
    const vx = read(at) - bx;
    const vy = read(at + 1) - by;
    const vz = read(at + 2) - bz;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const squared = nx * nx + ny * ny + nz * nz;
    const scale = squared > 0 ? 1 / Math.sqrt(squared) : 0;
    normals.set([nx * scale, ny * scale, nz * scale], at / 3);
  }
  return normals;
}

export function edgesGeometry(geometry: BufferGeometry, thresholdDeg: number): BufferGeometry {
  const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
  const positions = flat.getAttribute("position").array;
  const count = positions.length / 3;
  const same = weld(Int32Array.from(positions, (value) => Math.round(value * PRECISION)));
  const normals = faceNormals(positions);
  const limit = Math.cos(MathUtils.DEG2RAD * thresholdDeg);
  const open = new Map<number, number>();
  const vertices: number[] = [];
  const draw = (from: number, to: number) => {
    for (const vertex of [from, to])
      for (let axis = 0; axis < 3; axis += 1) vertices.push(positions[vertex * 3 + axis] as number);
  };
  const normalAt = (face: number, axis: number) => normals[face * 3 + axis] as number;
  for (let first = 0; first < count; first += 3) {
    const a = same[first] as number;
    const b = same[first + 1] as number;
    const c = same[first + 2] as number;
    if (a === b || b === c || c === a) continue;
    const face = first / 3;
    for (let side = 0; side < 3; side += 1) {
      const from = first + side;
      const to = first + ((side + 1) % 3);
      const start = same[from] as number;
      const end = same[to] as number;
      const back = open.get(end * count + start);
      if (back !== undefined && back >= 0) {
        const other = Math.floor(back / 3);
        const dot =
          normalAt(face, 0) * normalAt(other, 0) +
          normalAt(face, 1) * normalAt(other, 1) +
          normalAt(face, 2) * normalAt(other, 2);
        if (dot <= limit) draw(from, to);
        open.set(end * count + start, -1);
      } else if (!open.has(start * count + end)) open.set(start * count + end, from);
    }
  }
  for (const from of open.values()) if (from >= 0) draw(from, from % 3 === 2 ? from - 2 : from + 1);
  const edges = new BufferGeometry();
  edges.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  return edges;
}
