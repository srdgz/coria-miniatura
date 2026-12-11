import ReactThreeTestRenderer from "@react-three/test-renderer";
import { InstancedMesh } from "three";
import { describe, expect, it } from "vitest";
import type { CityData } from "../../domain/city/schema.ts";
import { Trees } from "./Trees.tsx";

const nature: CityData["nature"] = {
  trees: [
    [0, 0],
    [20, 5],
  ],
  treeRows: [],
  green: [],
  water: [],
  river: [],
};

describe("Trees", () => {
  it("adds the crowns, outlines and trunks of every tree", async () => {
    const renderer = await ReactThreeTestRenderer.create(<Trees nature={nature} heightAt={() => 100} />);
    for (const name of ["tree-crowns", "tree-outlines", "tree-trunks"]) {
      const [node] = renderer.scene.findAll((item) => (item.instance as { name?: unknown }).name === name);
      const mesh: unknown = node?.instance;
      expect(mesh).toBeInstanceOf(InstancedMesh);
      if (mesh instanceof InstancedMesh) expect(mesh.count).toBe(2);
    }
  });
});
