export type Vec2 = readonly [x: number, z: number];

export type Ring = readonly Vec2[];

export type Line = readonly Vec2[];

export type Bounds = {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
};

export function signedArea(ring: Ring): number {
  let sum = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const [x1, z1] = ring[index] as Vec2;
    const [x2, z2] = ring[(index + 1) % ring.length] as Vec2;
    sum += x1 * z2 - x2 * z1;
  }
  return sum / 2;
}

export function area(ring: Ring): number {
  return Math.abs(signedArea(ring));
}

export function withOrientation(ring: Ring, positive: boolean): Ring {
  return signedArea(ring) >= 0 === positive ? ring : [...ring].reverse();
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function removeDuplicates(points: readonly Vec2[], epsilon = 0.01): Vec2[] {
  const result: Vec2[] = [];
  for (const point of points) {
    const last = result.at(-1);
    if (last === undefined || distance(last, point) > epsilon) result.push(point);
  }
  if (result.length > 1 && distance(result[0] as Vec2, result.at(-1) as Vec2) <= epsilon) result.pop();
  return result;
}

export function distanceToSegment(point: Vec2, start: Vec2, end: Vec2): number {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared === 0) return distance(point, start);
  const t = Math.max(
    0,
    Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / lengthSquared),
  );
  return distance(point, [start[0] + t * dx, start[1] + t * dz]);
}

function douglasPeucker(points: readonly Vec2[], tolerance: number): Vec2[] {
  const first = points[0] as Vec2;
  const last = points.at(-1) as Vec2;
  let farthest = 0;
  let farthestIndex = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const value = distanceToSegment(points[index] as Vec2, first, last);
    if (value > farthest) {
      farthest = value;
      farthestIndex = index;
    }
  }
  if (farthest <= tolerance) return [first, last];
  const left = douglasPeucker(points.slice(0, farthestIndex + 1), tolerance);
  const right = douglasPeucker(points.slice(farthestIndex), tolerance);
  return [...left.slice(0, -1), ...right];
}

export function simplifyLine(line: Line, tolerance: number): Vec2[] {
  if (line.length < 3) return [...line];
  return douglasPeucker(line, tolerance);
}

export function simplifyRing(ring: Ring, tolerance: number): Vec2[] {
  if (ring.length < 4) return [...ring];
  let anchor = 0;
  let farthest = -1;
  const start = ring[0] as Vec2;
  for (let index = 1; index < ring.length; index += 1) {
    const value = distance(start, ring[index] as Vec2);
    if (value > farthest) {
      farthest = value;
      anchor = index;
    }
  }
  const firstHalf = douglasPeucker(ring.slice(0, anchor + 1), tolerance);
  const secondHalf = douglasPeucker([...ring.slice(anchor), start], tolerance);
  return [...firstHalf.slice(0, -1), ...secondHalf.slice(0, -1)];
}

export function centroid(ring: Ring): Vec2 {
  const doubled = signedArea(ring) * 2;
  if (Math.abs(doubled) < 1e-9) {
    const sum = ring.reduce<[number, number]>((total, [x, z]) => [total[0] + x, total[1] + z], [0, 0]);
    return [sum[0] / ring.length, sum[1] / ring.length];
  }
  let cx = 0;
  let cz = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const [x1, z1] = ring[index] as Vec2;
    const [x2, z2] = ring[(index + 1) % ring.length] as Vec2;
    const cross = x1 * z2 - x2 * z1;
    cx += (x1 + x2) * cross;
    cz += (z1 + z2) * cross;
  }
  return [cx / (3 * doubled), cz / (3 * doubled)];
}

export function pointInRing(point: Vec2, ring: Ring): boolean {
  const [px, pz] = point;
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const [x1, z1] = ring[index] as Vec2;
    const [x2, z2] = ring[previous] as Vec2;
    if (z1 > pz !== z2 > pz && px < ((x2 - x1) * (pz - z1)) / (z2 - z1) + x1) inside = !inside;
  }
  return inside;
}

export function bounds(points: readonly Vec2[]): Bounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

export function convexHull(points: readonly Vec2[]): Vec2[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const build = (list: Vec2[]) => {
    const hull: Vec2[] = [];
    for (const point of list) {
      while (hull.length >= 2 && cross(hull.at(-2) as Vec2, hull.at(-1) as Vec2, point) <= 0) hull.pop();
      hull.push(point);
    }
    hull.pop();
    return hull;
  };
  return [...build(sorted), ...build([...sorted].reverse())];
}

export type OrientedBox = {
  readonly length: number;
  readonly width: number;
  readonly angle: number;
  readonly center: Vec2;
};

export function orientedBox(ring: Ring): OrientedBox {
  const hull = convexHull(ring);
  let best: OrientedBox = { length: 0, width: 0, angle: 0, center: [0, 0] };
  let bestArea = Infinity;
  for (let index = 0; index < hull.length; index += 1) {
    const a = hull[index] as Vec2;
    const b = hull[(index + 1) % hull.length] as Vec2;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rotated = hull.map(([x, z]): Vec2 => [x * cos + z * sin, -x * sin + z * cos]);
    const box = bounds(rotated);
    const sizeA = box.maxX - box.minX;
    const sizeB = box.maxZ - box.minZ;
    if (sizeA * sizeB < bestArea - 1e-9) {
      bestArea = sizeA * sizeB;
      const middleA = (box.minX + box.maxX) / 2;
      const middleB = (box.minZ + box.maxZ) / 2;
      const center: Vec2 = [middleA * cos - middleB * sin, middleA * sin + middleB * cos];
      best =
        sizeA >= sizeB
          ? { length: sizeA, width: sizeB, angle, center }
          : { length: sizeB, width: sizeA, angle: angle + Math.PI / 2, center };
    }
  }
  return best;
}

export function densify(line: Line, maxSegment: number): Vec2[] {
  const result: Vec2[] = [];
  for (let index = 0; index < line.length; index += 1) {
    const point = line[index] as Vec2;
    const next = line[index + 1];
    result.push(point);
    if (next === undefined) continue;
    const steps = Math.ceil(distance(point, next) / maxSegment);
    for (let step = 1; step < steps; step += 1) {
      const t = step / steps;
      result.push([point[0] + (next[0] - point[0]) * t, point[1] + (next[1] - point[1]) * t]);
    }
  }
  return result;
}

export function lineLength(line: Line): number {
  let total = 0;
  for (let index = 1; index < line.length; index += 1)
    total += distance(line[index - 1] as Vec2, line[index] as Vec2);
  return total;
}

export function radialEnvelope(points: readonly Vec2[], center: Vec2, sectors: number): Vec2[] {
  const farthest = new Map<number, { point: Vec2; radius: number }>();
  for (const point of points) {
    const dx = point[0] - center[0];
    const dz = point[1] - center[1];
    const angle = Math.atan2(dz, dx) + Math.PI;
    const sector = Math.min(sectors - 1, Math.floor((angle / (2 * Math.PI)) * sectors));
    const radius = Math.hypot(dx, dz);
    const current = farthest.get(sector);
    if (current === undefined || radius > current.radius) farthest.set(sector, { point, radius });
  }
  return [...farthest.entries()].sort(([a], [b]) => a - b).map(([, { point }]) => point);
}

export function bufferLine(line: Line, width: number): Vec2[] {
  const half = width / 2;
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  for (let index = 0; index < line.length; index += 1) {
    const point = line[index] as Vec2;
    const previous = line[Math.max(0, index - 1)] as Vec2;
    const next = line[Math.min(line.length - 1, index + 1)] as Vec2;
    const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1;
    const nx = -(next[1] - previous[1]) / length;
    const nz = (next[0] - previous[0]) / length;
    left.push([point[0] + nx * half, point[1] + nz * half]);
    right.push([point[0] - nx * half, point[1] - nz * half]);
  }
  return [...left, ...right.reverse()];
}

export function insetRing(ring: Ring, inset: number, miterLimit = 3): Vec2[] {
  const inward = signedArea(ring) > 0 ? 1 : -1;
  const count = ring.length;
  const normalOf = (index: number): Vec2 => {
    const [ax, az] = ring[index % count] as Vec2;
    const [bx, bz] = ring[(index + 1) % count] as Vec2;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    return [(-(bz - az) / length) * inward, ((bx - ax) / length) * inward];
  };
  return ring.map(([x, z], index) => {
    const [n1x, n1z] = normalOf(index + count - 1);
    const [n2x, n2z] = normalOf(index);
    const bx = n1x + n2x;
    const bz = n1z + n2z;
    const cosine = (bx * n1x + bz * n1z) / (Math.hypot(bx, bz) || 1);
    const reach = Math.min(inset / Math.max(cosine, 1e-6), inset * miterLimit);
    const length = Math.hypot(bx, bz);
    return length === 0
      ? [x + n1x * inset, z + n1z * inset]
      : [x + (bx / length) * reach, z + (bz / length) * reach];
  });
}
