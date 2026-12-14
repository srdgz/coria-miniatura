export type ScreenPoint<T> = { readonly id: T; readonly x: number; readonly y: number };

export type Cluster<T> = { readonly ids: readonly T[]; readonly x: number; readonly y: number };

export function clusterPoints<T>(points: readonly ScreenPoint<T>[], minGapPx: number): Cluster<T>[] {
  const root = points.map((_, index) => index);
  const find = (index: number): number => {
    let current = index;
    while (root[current] !== current) current = root[current] as number;
    return current;
  };
  points.forEach((a, i) => {
    points.forEach((b, j) => {
      if (j <= i || Math.hypot(a.x - b.x, a.y - b.y) >= minGapPx) return;
      root[find(j)] = find(i);
    });
  });
  const groups = new Map<number, ScreenPoint<T>[]>();
  points.forEach((point, index) => {
    const key = find(index);
    groups.set(key, [...(groups.get(key) ?? []), point]);
  });
  return [...groups.values()].map((members) => ({
    ids: members.map(({ id }) => id),
    x: members.reduce((sum, { x }) => sum + x, 0) / members.length,
    y: members.reduce((sum, { y }) => sum + y, 0) / members.length,
  }));
}
