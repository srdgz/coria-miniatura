import { Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { TreeSpot } from "../../domain/city/trees.ts";
import { buildTrees, treeTransforms } from "./treeMeshes.ts";

const shape = { radius: 2, trunk: 1.5, outlineScale: 1.1, outline: 0.1 };
const spots: TreeSpot[] = [
  { x: 10, z: 20, size: 1, kind: "single" },
  { x: -5, z: 7, size: 0.5, kind: "orchard" },
];

describe("treeTransforms", () => {
  it("stands the crown on its trunk above the ground and wraps it in a slightly larger outline", () => {
    const parts = treeTransforms(spots[0] as TreeSpot, 100, shape);
    expect(parts.crown.position.toArray()).toEqual([10, 100 + 1.5 + 2 * 0.85, 20]);
    expect(parts.crown.scale.toArray()).toEqual([2, 1.8, 2]);
    expect(parts.outline.scale.x).toBeCloseTo(2 * 1.1 + 0.1, 6);
    expect(parts.trunk.position.y - parts.trunk.scale.y / 2).toBeCloseTo(100, 6);
  });

  it("scales a smaller tree down", () => {
    const parts = treeTransforms(spots[1] as TreeSpot, 0, shape);
    expect(parts.crown.scale.x).toBe(1);
  });
});

describe("buildTrees", () => {
  it("draws every tree in three instanced meshes, the crowns casting shadows", () => {
    const crown = new MeshStandardMaterial();
    const meshes = buildTrees(spots, () => 50, shape, { crown, ink: "#5A4632" });
    expect([meshes.crowns.count, meshes.outlines.count, meshes.trunks.count]).toEqual([2, 2, 2]);
    expect(meshes.crowns.material).toBe(crown);
    expect(meshes.crowns.castShadow).toBe(true);
    const matrix = new Matrix4();
    meshes.crowns.getMatrixAt(1, matrix);
    const position = new Vector3().setFromMatrixPosition(matrix);
    expect(position.x).toBe(-5);
    expect(position.z).toBe(7);
    meshes.dispose();
  });
});
