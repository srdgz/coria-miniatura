import ReactThreeTestRenderer from "@react-three/test-renderer";
import { BufferAttribute, BufferGeometry, LineSegments, Mesh } from "three";
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useAppStore } from "../../state/store.ts";
import type { Building } from "../../domain/city/schema.ts";
import { FACADE_ATTRIBUTE } from "../geometry/builders.ts";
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

afterEach(() => {
  useAppStore.setState({ openLandmark: null });
});

describe("Buildings", () => {
  it("loses its wash while a place is open, so the place stands out", async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <Buildings buildings={buildings} heightAt={() => 260} />,
    );
    const material = () => {
      const mesh: unknown = renderer.scene.findByProps({ name: "buildings-intramuros" }).instance;
      if (!(mesh instanceof Mesh)) throw new Error("no mesh");
      return mesh.material as unknown;
    };
    const washed = material();
    await act(async () => {
      useAppStore.getState().setOpenLandmark("castle");
      await Promise.resolve();
    });
    expect(material()).not.toBe(washed);
    expect(renderer.scene.findByProps({ name: "buildings" }).instance.userData).toEqual({ sketched: true });
    await act(async () => {
      useAppStore.getState().setOpenLandmark(null);
      await Promise.resolve();
    });
    expect(material()).toBe(washed);
  });

  it("merges the buildings inside and outside the walls into one mesh and one ink outline each", async () => {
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
      expect(position.count).toBeGreaterThan(30);
      expect(geometry.hasAttribute("color")).toBe(true);
      expect(geometry.hasAttribute(FACADE_ATTRIBUTE)).toBe(true);
      const ink: unknown = renderer.scene.findByProps({ name: `${name}-ink` }).instance;
      expect(ink).toBeInstanceOf(LineSegments);
    }
  });
});
