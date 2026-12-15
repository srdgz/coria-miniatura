import { distance, densify, type Line, type Vec2 } from "../geo/polygon.ts";
import type { Wall } from "./schema.ts";

export const RAILING = { reachM: 45, minGapM: 3, maxGapM: 40, stepM: 1 } as const;

type Piece = readonly Vec2[];

function outlineOf(wall: Wall): Piece {
  const { type, points } = wall.outline;
  return densify(type === "ring" ? [...points, points[0] as Vec2] : points, RAILING.stepM);
}

function gapTo(point: Vec2, piece: Piece): number {
  return Math.min(...piece.map((other) => distance(point, other)));
}

export function viewpointRailings(viewpoints: readonly Vec2[], walls: readonly Wall[]): Line[] {
  const pieces = walls.map(outlineOf);
  return viewpoints.flatMap((viewpoint): Line[] => {
    const [first, second] = pieces
      .map((piece) => ({ piece, gap: gapTo(viewpoint, piece) }))
      .filter(({ gap }) => gap <= RAILING.reachM)
      .sort((a, b) => a.gap - b.gap);
    if (first === undefined || second === undefined) return [];
    const near = (piece: Piece) => piece.filter((point) => distance(point, viewpoint) <= RAILING.reachM);
    let best: { gap: number; line: Line } = { gap: Infinity, line: [] };
    for (const from of near(first.piece))
      for (const to of near(second.piece)) {
        const gap = distance(from, to);
        if (gap < best.gap) best = { gap, line: [from, to] };
      }
    return best.gap >= RAILING.minGapM && best.gap <= RAILING.maxGapM ? [best.line] : [];
  });
}
