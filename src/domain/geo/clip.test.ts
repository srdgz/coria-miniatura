import { describe, expect, it } from "vitest";
import { clipLine, clipRing, clipBelow, evaluate } from "./clip.ts";
import { area, type Vec2 } from "./polygon.ts";

const box = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };

describe("clipLine", () => {
  it("keeps a line that is fully inside", () => {
    const line: Vec2[] = [
      [1, 1],
      [5, 5],
      [9, 1],
    ];
    expect(clipLine(line, box)).toEqual([line]);
  });

  it("cuts a line at the edges of the box", () => {
    expect(
      clipLine(
        [
          [-5, 5],
          [15, 5],
        ],
        box,
      ),
    ).toEqual([
      [
        [0, 5],
        [10, 5],
      ],
    ]);
  });

  it("splits a line that leaves the box and comes back", () => {
    const pieces = clipLine(
      [
        [2, 2],
        [2, 20],
        [8, 20],
        [8, 2],
      ],
      box,
    );
    expect(pieces).toEqual([
      [
        [2, 2],
        [2, 10],
      ],
      [
        [8, 10],
        [8, 2],
      ],
    ]);
  });

  it("starts a new piece when a corner is cut right after leaving", () => {
    const pieces = clipLine(
      [
        [5, 5],
        [5, 15],
        [15, 3],
      ],
      box,
    );
    expect(pieces).toHaveLength(2);
    expect(pieces[0]).toEqual([
      [5, 5],
      [5, 10],
    ]);
    expect(pieces[1]?.[0]?.[1]).toBeCloseTo(10, 9);
    expect(pieces[1]?.[1]).toEqual([10, 9]);
  });

  it("drops lines that never enter the box", () => {
    expect(
      clipLine(
        [
          [20, 20],
          [30, 20],
        ],
        box,
      ),
    ).toEqual([]);
    expect(
      clipLine(
        [
          [-5, 20],
          [-5, -20],
        ],
        box,
      ),
    ).toEqual([]);
    expect(
      clipLine(
        [
          [-5, 15],
          [15, 30],
        ],
        box,
      ),
    ).toEqual([]);
  });
});

describe("clipRing", () => {
  it("cuts a ring to the box", () => {
    const ring: Vec2[] = [
      [-5, -5],
      [5, -5],
      [5, 5],
      [-5, 5],
    ];
    expect(area(clipRing(ring, box))).toBe(25);
  });

  it("keeps a ring that is fully inside and removes one that is outside", () => {
    const inside: Vec2[] = [
      [1, 1],
      [4, 1],
      [4, 4],
    ];
    expect(clipRing(inside, box)).toEqual(inside);
    expect(
      clipRing(
        [
          [20, 20],
          [30, 20],
          [30, 30],
        ],
        box,
      ),
    ).toEqual([]);
  });
});

describe("clipBelow", () => {
  const square: Vec2[] = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ];

  it("keeps the part of a polygon where the linear function is not positive", () => {
    const piece = clipBelow(square, { a: 1, b: 0, c: -1 });
    expect(piece).toEqual([
      [0, 0],
      [1, 0],
      [1, 4],
      [0, 4],
    ]);
  });

  it("keeps a polygon whole when it touches the line and returns nothing when it is beyond it", () => {
    expect(clipBelow(square, { a: 1, b: 0, c: -4 })).toEqual(square);
    expect(clipBelow(square, { a: -1, b: 0, c: 5 })).toEqual([]);
  });

  it("evaluates a linear function at a point", () => {
    expect(evaluate({ a: 2, b: -1, c: 3 }, [1, 4])).toBe(1);
  });
});
