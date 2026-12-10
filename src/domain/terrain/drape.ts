import type { Vec2 } from "../geo/polygon.ts";

export type Ribbon = { readonly positions: Float32Array; readonly indices: Uint32Array };

export function ribbon(
  line: readonly Vec2[],
  width: number,
  heightAt: (x: number, z: number) => number,
  lift = 0,
): Ribbon {
  const half = width / 2;
  const positions = new Float32Array(line.length * 6);
  for (let index = 0; index < line.length; index += 1) {
    const point = line[index] as Vec2;
    const previous = line[Math.max(0, index - 1)] as Vec2;
    const next = line[Math.min(line.length - 1, index + 1)] as Vec2;
    const dx = next[0] - previous[0];
    const dz = next[1] - previous[1];
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length;
    const nz = dx / length;
    const y = heightAt(point[0], point[1]) + lift;
    positions.set(
      [point[0] + nx * half, y, point[1] + nz * half, point[0] - nx * half, y, point[1] - nz * half],
      index * 6,
    );
  }
  const indices = new Uint32Array(Math.max(0, line.length - 1) * 6);
  for (let index = 0; index < line.length - 1; index += 1) {
    const a = index * 2;
    indices.set([a, a + 2, a + 1, a + 1, a + 2, a + 3], index * 6);
  }
  return { positions, indices };
}
