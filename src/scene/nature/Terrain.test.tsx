import ReactThreeTestRenderer from "@react-three/test-renderer";
import { Color, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import type { Heightmap } from "../../domain/terrain/heightmap.ts";
import { palette, terrainColors } from "../../theme/tokens.ts";
import { HATCHING_CACHE_KEY } from "../materials/hatching.ts";
import { Terrain } from "./Terrain.tsx";

const map: Heightmap = {
  columns: 2,
  rows: 2,
  minX: -5,
  maxX: 5,
  minZ: -5,
  maxZ: 5,
  values: [220, 230, 240, 250],
};
const rect = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
const disc = { centerX: 0, centerZ: 0, radius: 5 };
const hex = (color: string) => `#${new Color(color).getHexString()}`;

describe("Terrain", () => {
  it("paints the ground as paper and the cut sides as the section colour, hatched, and takes shadows", async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <Terrain map={map} disc={disc} rect={rect} bottom={200} rings={2} segments={12} />,
    );
    const mesh: unknown = renderer.scene.findByProps({ name: "terrain" }).instance;
    if (!(mesh instanceof Mesh)) throw new Error("terrain is not a mesh");
    const material: unknown = mesh.material;
    const materials = (Array.isArray(material) ? material : [material]).filter(
      (item): item is MeshStandardMaterial => item instanceof MeshStandardMaterial,
    );
    expect(materials.map((item) => `#${item.color.getHexString()}`)).toEqual([
      hex(palette.paper),
      hex(terrainColors.section),
    ]);
    expect(materials.every((item) => item.customProgramCacheKey() === HATCHING_CACHE_KEY)).toBe(true);
    expect(mesh.receiveShadow).toBe(true);
  });
});
