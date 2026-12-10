import ReactThreeTestRenderer from "@react-three/test-renderer";
import { BoxGeometry, Color, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { modelBase } from "../../domain/model/area.ts";
import { palette } from "../../theme/tokens.ts";
import { ModelBase } from "./ModelBase.tsx";

async function renderBase() {
  const renderer = await ReactThreeTestRenderer.create(<ModelBase />);
  const mesh: unknown = renderer.scene.findByProps({ name: "model-base" }).instance;
  if (!(mesh instanceof Mesh)) throw new Error("model-base is not a mesh");
  const geometry: unknown = mesh.geometry;
  if (!(geometry instanceof BoxGeometry)) throw new Error("model-base is not a box");
  const material: unknown = mesh.material;
  const materials: unknown[] = Array.isArray(material) ? material : [material];
  const standard = materials.filter((item) => item instanceof MeshStandardMaterial);
  return { mesh, geometry, materials: standard };
}

describe("ModelBase", () => {
  it("measures the projected model area", async () => {
    const { geometry } = await renderBase();
    const base = modelBase();
    expect(geometry.parameters.width).toBeCloseTo(base.width, 6);
    expect(geometry.parameters.depth).toBeCloseTo(base.depth, 6);
    expect(geometry.parameters.height).toBe(base.thickness);
  });

  it("sits with its top face at ground level", async () => {
    const { mesh, geometry } = await renderBase();
    expect(mesh.position.y + geometry.parameters.height / 2).toBe(0);
  });

  it("paints the top as paper and the sides as shaded paper", async () => {
    const { materials } = await renderBase();
    const colours = materials.map((material) => `#${material.color.getHexString().toUpperCase()}`);
    const paper = `#${new Color(palette.paper).getHexString().toUpperCase()}`;
    const shade = `#${new Color(palette.paperShade).getHexString().toUpperCase()}`;
    expect(colours).toEqual([shade, shade, paper, shade, shade, shade]);
  });

  it("receives shadows", async () => {
    const { mesh } = await renderBase();
    expect(mesh.receiveShadow).toBe(true);
  });
});
