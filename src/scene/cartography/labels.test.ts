import { describe, expect, it } from "vitest";
import { labelGeometry, layoutAtlas, paintLabels, type LabelCanvas } from "./labels.ts";

describe("layoutAtlas", () => {
  it("packs labels in rows and starts a new row when one does not fit", () => {
    const { rects, height } = layoutAtlas([400, 500, 300], 1000, 40, 10);
    expect(rects).toEqual([
      { x: 10, y: 10, width: 400, height: 40 },
      { x: 420, y: 10, width: 500, height: 40 },
      { x: 10, y: 60, width: 300, height: 40 },
    ]);
    expect(height).toBe(110);
  });
});

describe("paintLabels", () => {
  it("writes each name with a paper halo under the ink", () => {
    const calls: string[] = [];
    const canvas: LabelCanvas = {
      font: "",
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      lineJoin: "miter",
      textBaseline: "alphabetic",
      textAlign: "left",
      fillText: (text, x, y) => calls.push(`fill ${text} ${String(x)} ${String(y)}`),
      strokeText: (text) => calls.push(`halo ${text}`),
    };
    paintLabels(canvas, ["Calle Oscura"], [{ x: 4, y: 10, width: 90, height: 20 }], {
      font: "italic 20px Fell",
      ink: "ink",
      halo: "paper",
      haloPx: 4,
    });
    expect(calls).toEqual(["halo Calle Oscura", "fill Calle Oscura 4 20"]);
    expect([canvas.font, canvas.lineWidth, canvas.strokeStyle]).toEqual(["italic 20px Fell", 4, "paper"]);
  });
});

describe("labelGeometry", () => {
  it("lays a band along the street over the ground, its top to the north, mapped to the label", () => {
    const geometry = labelGeometry(
      [
        {
          name: "Calle",
          line: [
            [0, 0],
            [10, 0],
          ],
        },
      ],
      [{ x: 0, y: 0, width: 100, height: 50 }],
      { width: 200, height: 100 },
      { height: 4, lift: 0.5, step: 5, heightAt: () => 100 },
    );
    const position = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    expect(position.count).toBe(6);
    expect([position.getX(0), position.getY(0), position.getZ(0)]).toEqual([0, 100.5, -2]);
    expect([position.getZ(1)]).toEqual([2]);
    expect([uv.getX(0), uv.getY(0), uv.getY(1)]).toEqual([0, 1, 0.5]);
    expect(uv.getX(4)).toBeCloseTo(0.5, 6);
    expect(geometry.getIndex()?.count).toBe(12);
  });
});
