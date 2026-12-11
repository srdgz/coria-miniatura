import ReactThreeTestRenderer from "@react-three/test-renderer";
import { LineSegments, Mesh } from "three";
import { describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cityDataSchema } from "../../domain/city/schema.ts";
import { LANDMARKS } from "../../domain/landmarks/catalogue.ts";
import { Landmarks } from "./Landmarks.tsx";

describe("Landmarks", () => {
  it("draws each place as its own inked mesh", async () => {
    const data = cityDataSchema.parse(city);
    const renderer = await ReactThreeTestRenderer.create(<Landmarks city={data} heightAt={() => 250} />);
    for (const { id } of LANDMARKS) {
      const body: unknown = renderer.scene.findByProps({ name: `landmark-${id}-body` }).instance;
      expect(body, id).toBeInstanceOf(Mesh);
      if (body instanceof Mesh) expect(body.castShadow).toBe(true);
      expect(renderer.scene.findByProps({ name: `landmark-${id}-ink` }).instance).toBeInstanceOf(
        LineSegments,
      );
    }
  });
});
