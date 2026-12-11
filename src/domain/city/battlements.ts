import { withOrientation, type Ring, type Vec2 } from "../geo/polygon.ts";

export const MERLON_SPACING_M = 2.4;
export const MERLON_LENGTH_M = 1.2;
export const MERLON_DEPTH_M = 0.7;
export const MERLON_HEIGHT_M = 1.1;

export type Merlon = readonly [Vec2, Vec2, Vec2, Vec2];

export function merlons(
  ring: Ring,
  spacing = MERLON_SPACING_M,
  length = MERLON_LENGTH_M,
  depth = MERLON_DEPTH_M,
): Merlon[] {
  const outline = withOrientation(ring, true);
  const result: Merlon[] = [];
  let carried = (spacing - length) / 2;
  for (let index = 0; index < outline.length; index += 1) {
    const [ax, az] = outline[index] as Vec2;
    const [bx, bz] = outline[(index + 1) % outline.length] as Vec2;
    const edge = Math.hypot(bx - ax, bz - az);
    if (edge === 0) continue;
    const dx = (bx - ax) / edge;
    const dz = (bz - az) / edge;
    const inward: Vec2 = [-dz * depth, dx * depth];
    let offset = carried;
    while (offset + length <= edge) {
      const start: Vec2 = [ax + dx * offset, az + dz * offset];
      const end: Vec2 = [ax + dx * (offset + length), az + dz * (offset + length)];
      result.push([
        start,
        end,
        [end[0] + inward[0], end[1] + inward[1]],
        [start[0] + inward[0], start[1] + inward[1]],
      ]);
      offset += spacing;
    }
    carried = Math.max(0, offset - edge);
  }
  return result;
}
