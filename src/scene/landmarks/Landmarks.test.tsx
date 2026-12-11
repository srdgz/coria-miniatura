import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import { LineBasicMaterial, LineSegments, Mesh } from "three";
import { afterEach, describe, expect, it } from "vitest";
import city from "../../data/city/coria.city.json";
import { cityDataSchema } from "../../domain/city/schema.ts";
import { LANDMARKS, createSite } from "../../domain/landmarks/catalogue.ts";
import { useAppStore } from "../../state/store.ts";
import { palette } from "../../theme/tokens.ts";
import { Landmarks } from "./Landmarks.tsx";

const heightAt = () => 250;
const site = createSite(cityDataSchema.parse(city), heightAt);
const entries = LANDMARKS.map((landmark) => ({ landmark, model: landmark.model(site) }));

afterEach(() => {
  useAppStore.setState({ categoryFilter: null, pointedLandmark: null });
});

describe("Landmarks", () => {
  it("draws each place as its own inked mesh", async () => {
    const renderer = await ReactThreeTestRenderer.create(<Landmarks entries={entries} heightAt={heightAt} />);
    for (const { id } of LANDMARKS) {
      const body: unknown = renderer.scene.findByProps({ name: `landmark-${id}-body` }).instance;
      expect(body, id).toBeInstanceOf(Mesh);
      if (body instanceof Mesh) expect(body.castShadow).toBe(true);
      expect(renderer.scene.findByProps({ name: `landmark-${id}-ink` }).instance).toBeInstanceOf(
        LineSegments,
      );
    }
  });

  it("sketches the places of the other categories and inks the pointed one in rubric", async () => {
    const renderer = await ReactThreeTestRenderer.create(<Landmarks entries={entries} heightAt={heightAt} />);
    const material = (id: string) => {
      const body: unknown = renderer.scene.findByProps({ name: `landmark-${id}-body` }).instance;
      if (!(body instanceof Mesh)) throw new Error(id);
      return body.material as unknown;
    };
    const washed = material("castle");
    await act(async () => {
      useAppStore.getState().setCategoryFilter("religious");
      useAppStore.getState().setPointedLandmark("cathedral");
      await Promise.resolve();
    });
    expect(material("cathedral")).toBe(washed);
    expect(material("castle")).not.toBe(washed);
    const ink: unknown = renderer.scene.findByProps({ name: "landmark-cathedral-ink" }).instance;
    if (!(ink instanceof LineSegments) || !(ink.material instanceof LineBasicMaterial))
      throw new Error("ink");
    expect(`#${ink.material.color.getHexString().toUpperCase()}`).toBe(palette.rubric);
  });
});
