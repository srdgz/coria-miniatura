import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import { LineBasicMaterial, LineSegments, Mesh } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  vi.unstubAllGlobals();
  useAppStore.setState({
    categoryFilter: null,
    pointedLandmark: null,
    openLandmark: null,
    requestedLandmark: null,
  });
});

describe("Landmarks", () => {
  it("draws each place as its own inked mesh", async () => {
    const renderer = await ReactThreeTestRenderer.create(<Landmarks entries={entries} heightAt={heightAt} />);
    expect(renderer.scene.findAllByProps({ name: "flood-spots" })).toHaveLength(2);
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
    const washed = material("royal-jail");
    const floodlit = material("cathedral");
    expect(floodlit).not.toBe(washed);
    expect(material("castle")).not.toBe(floodlit);
    expect(material("castle")).not.toBe(washed);
    await act(async () => {
      useAppStore.getState().setCategoryFilter("religious");
      useAppStore.getState().setPointedLandmark("cathedral");
      await Promise.resolve();
    });
    expect(material("cathedral")).toBe(floodlit);
    expect(material("royal-jail")).not.toBe(washed);
    const ink: unknown = renderer.scene.findByProps({ name: "landmark-cathedral-ink" }).instance;
    if (!(ink instanceof LineSegments) || !(ink.material instanceof LineBasicMaterial))
      throw new Error("ink");
    expect(`#${ink.material.color.getHexString().toUpperCase()}`).toBe(palette.rubric);
  });

  it("keeps the open place washed and inked in rubric, whatever the legend says", async () => {
    const renderer = await ReactThreeTestRenderer.create(<Landmarks entries={entries} heightAt={heightAt} />);
    const group = (id: string) => renderer.scene.findByProps({ name: `landmark-${id}` }).instance.userData;
    await act(async () => {
      useAppStore.getState().setCategoryFilter("religious");
      useAppStore.getState().setOpenLandmark("castle");
      await Promise.resolve();
    });
    expect(group("castle")).toEqual({ dimmed: false, pointed: true });
    expect(group("cathedral")).toEqual({ dimmed: true, pointed: false });
  });

  it("asks to open a place when it is clicked, but not when the camera was dragged over it", async () => {
    const page = { body: { style: { cursor: "" } } };
    vi.stubGlobal("document", page);
    const renderer = await ReactThreeTestRenderer.create(<Landmarks entries={entries} heightAt={heightAt} />);
    const body = renderer.scene.findByProps({ name: "landmark-walls-body" });
    await renderer.fireEvent(body, "onPointerOver", { stopPropagation: () => undefined });
    expect(useAppStore.getState().pointedLandmark).toBe("walls");
    expect(page.body.style.cursor).toBe("pointer");
    await renderer.fireEvent(body, "onPointerOut");
    expect(page.body.style.cursor).toBe("");
    expect(useAppStore.getState().pointedLandmark).toBeNull();
    await renderer.fireEvent(body, "onClick", { delta: 40, stopPropagation: () => undefined });
    expect(useAppStore.getState().requestedLandmark).toBeNull();
    await renderer.fireEvent(body, "onClick", { delta: 1, stopPropagation: () => undefined });
    expect(useAppStore.getState().requestedLandmark).toBe("walls");
  });
});
