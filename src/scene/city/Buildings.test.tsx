import ReactThreeTestRenderer from "@react-three/test-renderer";
import { BufferAttribute, BufferGeometry, Mesh } from "three";
import { describe, expect, it } from "vitest";
import type { Building } from "../../domain/city/schema.ts";
import { Buildings } from "./Buildings.tsx";

const footprint = [
  [0, 0],
  [8, 0],
  [8, 8],
  [0, 8],
] as const;
const buildings: Building[] = [
  { id: 1, footprint, holes: [], base: 260, height: 7.4, roof: "hipped", zone: "intramuros" },
  { id: 2, footprint, holes: [], base: 225, height: 4.2, roof: "hipped", zone: "extramuros" },
];

describe("Buildings", () => {
  it("merges the buildings inside and outside the walls into one mesh each, casting shadows", async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <Buildings buildings={buildings} heightAt={() => 260} />,
    );
    for (const name of ["buildings-intramuros", "buildings-extramuros"]) {
      const mesh: unknown = renderer.scene.findByProps({ name }).instance;
      if (!(mesh instanceof Mesh)) throw new Error(`${name} is not a mesh`);
      expect(mesh.castShadow).toBe(true);
      const geometry: unknown = mesh.geometry;
      if (!(geometry instanceof BufferGeometry)) throw new Error(`${name} has no geometry`);
      const position: unknown = geometry.getAttribute("position");
      if (!(position instanceof BufferAttribute)) throw new Error(`${name} has no positions`);
      expect(position.count).toBe(30);
    }
  });
});
