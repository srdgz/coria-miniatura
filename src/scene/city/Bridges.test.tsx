import ReactThreeTestRenderer from "@react-three/test-renderer";
import { BufferAttribute, BufferGeometry, LineSegments, Mesh } from "three";
import { describe, expect, it } from "vitest";
import type { Street } from "../../domain/city/schema.ts";
import { Bridges } from "./Bridges.tsx";

const line = [
  [0, 0],
  [60, 0],
] as const;

describe("Bridges", () => {
  it("draws only the streets marked as bridges, in stone with an ink outline", async () => {
    const streets: Street[] = [
      { id: 1, kind: "residential", line, width: 6 },
      { id: 2, name: "Puente Medieval", kind: "pedestrian", line, width: 5, bridge: true },
    ];
    const renderer = await ReactThreeTestRenderer.create(<Bridges streets={streets} heightAt={() => 100} />);
    const vertices = (scene: typeof renderer.scene) => {
      const mesh: unknown = scene.findByProps({ name: "bridges-stone" }).instance;
      if (!(mesh instanceof Mesh)) throw new Error("bridges-stone is not a mesh");
      const geometry: unknown = mesh.geometry;
      if (!(geometry instanceof BufferGeometry)) throw new Error("No geometry");
      const position: unknown = geometry.getAttribute("position");
      if (!(position instanceof BufferAttribute)) throw new Error("No positions");
      return { mesh, count: position.count };
    };
    const alone = await ReactThreeTestRenderer.create(
      <Bridges streets={streets.filter((street) => street.bridge === true)} heightAt={() => 100} />,
    );
    const { mesh, count } = vertices(renderer.scene);
    expect(count).toBeGreaterThan(0);
    expect(count).toBe(vertices(alone.scene).count);
    expect(mesh.castShadow).toBe(true);
    expect(renderer.scene.findByProps({ name: "bridges-ink" }).instance).toBeInstanceOf(LineSegments);
  });
});
