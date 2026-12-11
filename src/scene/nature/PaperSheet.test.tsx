import ReactThreeTestRenderer from "@react-three/test-renderer";
import { BufferAttribute, BufferGeometry, Mesh } from "three";
import { describe, expect, it } from "vitest";
import { sheetStyle } from "../../theme/tokens.ts";
import { PaperSheet } from "./PaperSheet.tsx";
import { edgeGeometry, sheetGeometry } from "./sheetGeometry.ts";

const outline = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
] as const;

function positions(geometry: { getAttribute(name: string): unknown }) {
  const position = geometry.getAttribute("position");
  if (!(position instanceof BufferAttribute)) throw new Error("No positions");
  return position;
}

describe("sheetGeometry", () => {
  it("lays the sheet flat at its level, facing up, and moves the shadow aside", () => {
    const sheet = sheetGeometry(outline, 5);
    expect(positions(sheet).count).toBe(6);
    const normal = sheet.getAttribute("normal");
    expect(normal.getY(0)).toBeCloseTo(1, 6);
    expect(positions(sheet).getY(0)).toBe(5);
    const shadow = sheetGeometry(outline, 4, [3, 2]);
    const xs = Array.from({ length: 6 }, (_, index) => positions(shadow).getX(index));
    expect(Math.min(...xs)).toBe(3);
  });

  it("traces the edge through every point of the outline", () => {
    expect(positions(edgeGeometry(outline, 1)).count).toBe(4);
  });
});

describe("PaperSheet", () => {
  it("puts the paper on top of its shadow under the model", async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <PaperSheet rect={{ minX: -50, maxX: 50, minZ: -80, maxZ: 80 }} level={200} />,
    );
    const paper: unknown = renderer.scene.findByProps({ name: "paper-sheet-paper" }).instance;
    const shadow: unknown = renderer.scene.findByProps({ name: "paper-sheet-shadow" }).instance;
    if (!(paper instanceof Mesh) || !(shadow instanceof Mesh)) throw new Error("Sheet meshes are missing");
    expect(paper.receiveShadow).toBe(true);
    const paperGeometry: unknown = paper.geometry;
    const shadowGeometry: unknown = shadow.geometry;
    if (!(paperGeometry instanceof BufferGeometry) || !(shadowGeometry instanceof BufferGeometry))
      throw new Error("No geometry");
    expect(positions(paperGeometry).getY(0)).toBe(200);
    expect(positions(shadowGeometry).getY(0)).toBeCloseTo(200 - sheetStyle.shadowDrop, 4);
  });
});
