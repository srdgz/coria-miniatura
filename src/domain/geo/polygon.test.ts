import { describe, expect, it } from "vitest";
import {
  area,
  bounds,
  bufferLine,
  centroid,
  convexHull,
  densify,
  distance,
  lineLength,
  orientedBox,
  pointInRing,
  radialEnvelope,
  removeDuplicates,
  signedArea,
  simplifyLine,
  simplifyRing,
  withOrientation,
  type Vec2,
  distanceToSegment,
  insetRing,
} from "./polygon.ts";

const square: Vec2[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

describe("area", () => {
  it("measures a known square and keeps the winding in the sign", () => {
    expect(signedArea(square)).toBe(100);
    expect(signedArea([...square].reverse())).toBe(-100);
    expect(area([...square].reverse())).toBe(100);
  });

  it("turns a ring to the requested orientation", () => {
    expect(signedArea(withOrientation(square, false))).toBe(-100);
    expect(withOrientation(square, true)).toBe(square);
  });
});

describe("removeDuplicates", () => {
  it("drops repeated points and the closing point of a ring", () => {
    const ring: Vec2[] = [
      [0, 0],
      [0, 0.001],
      [10, 0],
      [10, 10],
      [0, 0],
    ];
    expect(removeDuplicates(ring)).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
  });

  it("keeps a single point", () => {
    expect(removeDuplicates([[1, 1]])).toEqual([[1, 1]]);
  });
});

describe("simplify", () => {
  it("removes points that do not change a line", () => {
    const line: Vec2[] = [
      [0, 0],
      [5, 0.1],
      [10, 0],
      [10, 10],
    ];
    expect(simplifyLine(line, 0.3)).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
  });

  it("keeps short lines and points that matter", () => {
    expect(
      simplifyLine(
        [
          [0, 0],
          [1, 1],
        ],
        1,
      ),
    ).toEqual([
      [0, 0],
      [1, 1],
    ]);
    expect(
      simplifyLine(
        [
          [0, 0],
          [5, 3],
          [10, 0],
        ],
        0.3,
      ),
    ).toHaveLength(3);
    expect(
      simplifyLine(
        [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        0.3,
      ),
    ).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });

  it("never flips or collapses a ring", () => {
    const ring: Vec2[] = [
      [0, 0],
      [5, 0.05],
      [10, 0],
      [10, 10],
      [5, 10.1],
      [0, 10],
    ];
    const simplified = simplifyRing(ring, 0.3);
    expect(simplified).toHaveLength(4);
    expect(Math.sign(signedArea(simplified))).toBe(Math.sign(signedArea(ring)));
    expect(area(simplified)).toBeCloseTo(100, 6);
  });

  it("leaves triangles alone", () => {
    const triangle: Vec2[] = [
      [0, 0],
      [1, 0],
      [0, 1],
    ];
    expect(simplifyRing(triangle, 5)).toEqual(triangle);
  });
});

describe("centroid", () => {
  it("finds the centre of a square", () => {
    expect(centroid(square)).toEqual([5, 5]);
  });

  it("falls back to the mean for a degenerate ring", () => {
    expect(
      centroid([
        [0, 0],
        [2, 0],
        [4, 0],
      ]),
    ).toEqual([2, 0]);
  });
});

describe("pointInRing", () => {
  it("tells inside from outside", () => {
    expect(pointInRing([5, 5], square)).toBe(true);
    expect(pointInRing([15, 5], square)).toBe(false);
    expect(pointInRing([5, -1], square)).toBe(false);
  });
});

describe("bounds and hull", () => {
  it("measures the bounds of a set of points", () => {
    expect(bounds(square)).toEqual({ minX: 0, maxX: 10, minZ: 0, maxZ: 10 });
  });

  it("keeps only the outer points", () => {
    const hull = convexHull([...square, [5, 5], [2, 8]]);
    expect(hull).toHaveLength(4);
    expect(area(hull)).toBe(100);
    expect(
      convexHull([
        [0, 0],
        [1, 1],
      ]),
    ).toHaveLength(2);
  });
});

describe("orientedBox", () => {
  it("measures a rotated rectangle by its own sides", () => {
    const angle = Math.PI / 6;
    const rotate = ([x, z]: Vec2): Vec2 => [
      x * Math.cos(angle) - z * Math.sin(angle),
      x * Math.sin(angle) + z * Math.cos(angle),
    ];
    const box = orientedBox(
      (
        [
          [0, 0],
          [20, 0],
          [20, 8],
          [0, 8],
        ] as Vec2[]
      ).map(rotate),
    );
    expect(box.length).toBeCloseTo(20, 6);
    expect(box.width).toBeCloseTo(8, 6);
    const [centerX, centerZ] = rotate([10, 4]);
    expect(box.center[0]).toBeCloseTo(centerX, 6);
    expect(box.center[1]).toBeCloseTo(centerZ, 6);
  });

  it("puts the long side first when the hull starts on the short one", () => {
    const box = orientedBox([
      [0, 0],
      [4, 0],
      [4, 12],
      [0, 12],
    ]);
    expect(box.length).toBeCloseTo(12, 6);
    expect(box.width).toBeCloseTo(4, 6);
    expect(box.center[0]).toBeCloseTo(2, 6);
    expect(box.center[1]).toBeCloseTo(6, 6);
    expect(Math.abs(Math.sin(box.angle))).toBeCloseTo(1, 6);
  });
});

describe("lines", () => {
  it("adds points so no segment is longer than asked", () => {
    const line = densify(
      [
        [0, 0],
        [10, 0],
      ],
      2,
    );
    expect(line).toHaveLength(6);
    expect(lineLength(line)).toBeCloseTo(10, 6);
    for (let index = 1; index < line.length; index += 1) {
      expect(distance(line[index - 1] as Vec2, line[index] as Vec2)).toBeLessThanOrEqual(2 + 1e-9);
    }
  });
});

describe("radialEnvelope", () => {
  it("keeps the outermost point of each sector around the centre", () => {
    const points: Vec2[] = [
      [10, 0],
      [5, 0],
      [0, 10],
      [-10, 0],
      [0, -10],
      [0, -3],
    ];
    const envelope = envelopeOf(points);
    expect(envelope).toHaveLength(4);
    expect(area(envelope)).toBe(200);
    expect(pointInRing([3, 3], envelope)).toBe(true);
  });
});

function envelopeOf(points: Vec2[]) {
  return radialEnvelope(points, [0, 0], 8);
}

describe("bufferLine", () => {
  it("turns a line into a band of the given width around it", () => {
    const band = bufferLine(
      [
        [0, 0],
        [10, 0],
      ],
      2,
    );
    expect(band).toEqual([
      [0, 1],
      [10, 1],
      [10, -1],
      [0, -1],
    ]);
    expect(area(band)).toBe(20);
  });

  it("collapses to the point itself when there is no direction", () => {
    expect(bufferLine([[3, 3]], 2)).toEqual([
      [3, 3],
      [3, 3],
    ]);
  });
});

describe("insetRing", () => {
  const square: Vec2[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];

  it("moves every edge inwards by the same distance, whichever way the ring turns", () => {
    expect(insetRing(square, 1).map(([x, z]) => [Number(x.toFixed(6)), Number(z.toFixed(6))])).toEqual([
      [1, 1],
      [9, 1],
      [9, 9],
      [1, 9],
    ]);
    expect(insetRing([...square].reverse(), 1)[0]?.map((value) => Number(value.toFixed(6)))).toEqual([1, 9]);
  });

  it("does not shoot far out of sharp corners", () => {
    const spike: Vec2[] = [
      [0, 0],
      [100, 1],
      [0, 2],
    ];
    const [, tip] = insetRing(spike, 1, 3);
    expect(distance(tip as Vec2, [100, 1])).toBeLessThanOrEqual(3.0001);
  });

  it("copes with an edge that turns straight back", () => {
    const back: Vec2[] = [
      [0, 0],
      [10, 0],
      [0, 0],
      [0, 10],
    ];
    expect(insetRing(back, 1)).toHaveLength(4);
  });

  it("copes with a corner drawn twice", () => {
    const twice: Vec2[] = [
      [0, 0],
      [10, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(insetRing(twice, 1)).toHaveLength(5);
  });
});

describe("distanceToSegment", () => {
  it("measures to the nearest point of the segment", () => {
    expect(distanceToSegment([5, 3], [0, 0], [10, 0])).toBe(3);
    expect(distanceToSegment([-3, 4], [0, 0], [10, 0])).toBe(5);
  });
});
