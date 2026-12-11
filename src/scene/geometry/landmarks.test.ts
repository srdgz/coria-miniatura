import { BufferAttribute, Color } from "three";
import { describe, expect, it } from "vitest";
import { block, combine } from "../../domain/landmarks/shapes.ts";
import { landmarkTones } from "../../theme/tokens.ts";
import { prismGeometry } from "./builders.ts";
import { PAVING_SINK_M, landmarkGeometry } from "./landmarks.ts";

const square = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
] as const;

const positions = (attribute: unknown) => {
  if (!(attribute instanceof BufferAttribute)) throw new Error("missing attribute");
  return attribute;
};

describe("extruded profiles", () => {
  it("closes a wall with a hole into a solid of the given depth", () => {
    const geometry = prismGeometry([], undefined, [
      {
        outline: square,
        holes: [
          [
            [4, 4],
            [6, 4],
            [6, 6],
            [4, 6],
          ],
        ],
        origin: [100, 50],
        direction: [0, 1],
        depth: 2,
        color: "#FF0000",
      },
    ]);
    const position = positions(geometry.getAttribute("position"));
    expect(position.count).toBe(8 * 3 * 2 + 4 * 6 + 4 * 6);
    const xs = Array.from({ length: position.count }, (_, index) => position.getX(index));
    expect(Math.min(...xs)).toBe(99);
    expect(Math.max(...xs)).toBe(101);
    const color = positions(geometry.getAttribute("color"));
    expect(color.getX(0)).toBeCloseTo(new Color("#FF0000").r, 6);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.max.y).toBe(10);
    expect(geometry.boundingBox?.max.z).toBe(60);
  });

  it("paints each prism and each profile with its own colour", () => {
    const geometry = prismGeometry(
      [
        {
          outer: square,
          holes: [],
          bottom: () => 0,
          top: () => 5,
          colors: { wall: "#00FF00", roof: "#0000FF" },
        },
      ],
      { wall: "#FFFFFF", roof: "#FFFFFF" },
      [{ outline: square, holes: [], origin: [0, 0], direction: [1, 0], depth: 1 }],
    );
    const color = positions(geometry.getAttribute("color"));
    const greens = Array.from({ length: color.count }, (_, index) => color.getY(index)).filter(
      (green) => green === 1,
    );
    expect(greens.length).toBeGreaterThan(0);
    expect(color.getX(0)).toBe(1);
  });
});

describe("landmarkGeometry", () => {
  it("draws solids in their tones, windows on request and pavings over the ground", () => {
    const ground = () => 100;
    const model = combine({
      solids: [block(ground, 100, square, { to: 8, wall: "ashlar", top: "tile", windows: true })],
      pavings: [{ outer: square, lift: 0.3, tone: "paving" }],
    });
    const geometry = landmarkGeometry(model, (x) => 100 + x / 100);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.y).toBeCloseTo(100 - 1.5, 6);
    expect(geometry.boundingBox?.max.y).toBe(108);
    expect(geometry.getAttribute("facade")).toBeDefined();
    const color = positions(geometry.getAttribute("color"));
    const ashlar = new Color(landmarkTones.ashlar);
    expect(color.getX(0)).toBeCloseTo(ashlar.r, 6);
    const ys = positions(geometry.getAttribute("position"));
    const lowest = Math.min(...Array.from({ length: ys.count }, (_, index) => ys.getY(index)));
    expect(lowest).toBeLessThanOrEqual(100 - PAVING_SINK_M);
  });

  it("puts a pointed roof on a solid that has one", () => {
    const model = combine({
      solids: [block(() => 0, 0, square, { to: 4, roof: { kind: "spire", rise: 3 }, wall: "stone" })],
    });
    const geometry = landmarkGeometry(model, () => 0);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.max.y).toBeCloseTo(7, 6);
  });
});
