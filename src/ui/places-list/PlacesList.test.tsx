import { page, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";
import { useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { PlacesList } from "./PlacesList.tsx";
import { PlacesPanel } from "./PlacesPanel.tsx";

afterEach(() => {
  useAppStore.setState({ categoryFilter: null, pointedLandmark: null });
});

describe("PlacesList", () => {
  it("lists the eight places in order, each linking to its page in the current language", async () => {
    const screen = await inLocale("pt", "/pt", <PlacesList />);
    const links = screen.getByRole("link").elements();
    expect(links).toHaveLength(8);
    expect(links[0]?.getAttribute("href")).toBe("/pt/local/catedral");
    expect(links[3]?.textContent).toContain("Ponte Medieval");
  });

  it("points the place on the model while the pointer or the focus is on it", async () => {
    const screen = await inLocale("es", "/", <PlacesList />);
    await screen.getByRole("link", { name: /Castillo de Coria/ }).hover();
    expect(useAppStore.getState().pointedLandmark).toBe("castle");
    await userEvent.unhover(screen.getByRole("link", { name: /Castillo de Coria/ }));
    expect(useAppStore.getState().pointedLandmark).toBeNull();
    await userEvent.keyboard("{Tab}");
    expect(useAppStore.getState().pointedLandmark).toBe("cathedral");
    await userEvent.keyboard("{Tab}");
    expect(useAppStore.getState().pointedLandmark).toBe("castle");
  });

  it("marks the places outside the chosen category", async () => {
    useAppStore.setState({ categoryFilter: "civil" });
    const screen = await inLocale("es", "/", <PlacesList />);
    const items = screen.getByRole("listitem").elements();
    expect(items.map((item) => item.dataset.dimmed)).toEqual([
      "true",
      "true",
      "true",
      "true",
      "false",
      "true",
      "true",
      "true",
    ]);
  });
});

describe("PlacesPanel", () => {
  it("holds the legend and the list in one panel, open on wide screens", async () => {
    await page.viewport(1280, 800);
    const screen = await inLocale("es", "/", <PlacesPanel />);
    await expect.element(screen.getByRole("complementary", { name: "Lugares y leyenda" })).toBeVisible();
    await expect.element(screen.getByRole("heading", { name: "Leyenda" })).toBeVisible();
    await expect.element(screen.getByRole("heading", { name: "Lugares" })).toBeVisible();
  });

  it("starts folded on a phone, so the model stays in view, and opens on demand", async () => {
    await page.viewport(390, 800);
    const screen = await inLocale("es", "/", <PlacesPanel />);
    await expect.element(screen.getByText("Leyenda", { exact: true })).not.toBeVisible();
    await screen.getByText("Lugares y leyenda").click();
    await expect.element(screen.getByRole("heading", { name: "Leyenda" })).toBeVisible();
  });
});
