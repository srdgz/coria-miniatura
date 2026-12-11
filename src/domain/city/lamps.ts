import { distance, type Line, type Vec2 } from "../geo/polygon.ts";

export function lampSpots(lines: readonly Line[], spacing: number): Vec2[] {
  const spots: Vec2[] = [];
  const cell = spacing;
  const grid = new Map<string, Vec2[]>();
  const key = (x: number, z: number) => `${String(Math.floor(x / cell))}:${String(Math.floor(z / cell))}`;
  const crowded = (point: Vec2) => {
    const [x, z] = point;
    for (let dx = -1; dx <= 1; dx += 1)
      for (let dz = -1; dz <= 1; dz += 1)
        for (const other of grid.get(key(x + dx * cell, z + dz * cell)) ?? [])
          if (distance(point, other) < spacing * 0.75) return true;
    return false;
  };
  const place = (point: Vec2) => {
    if (crowded(point)) return;
    spots.push(point);
    const slot = key(...point);
    grid.set(slot, [...(grid.get(slot) ?? []), point]);
  };
  for (const line of lines) {
    let carried = spacing / 2;
    for (let index = 0; index < line.length - 1; index += 1) {
      const from = line[index] as Vec2;
      const to = line[index + 1] as Vec2;
      const length = distance(from, to);
      let along = carried;
      while (along <= length) {
        const t = along / length;
        place([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
        along += spacing;
      }
      carried = along - length;
    }
  }
  return spots;
}
