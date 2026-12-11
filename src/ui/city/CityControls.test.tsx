import { afterEach, describe, expect, it } from "vitest";
import { useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { CityControls } from "./CityControls.tsx";

afterEach(() => {
  useAppStore.setState({ viewRequest: null, categoryFilter: null });
});

describe("CityControls", () => {
  it("starts the tour at the first place", async () => {
    const screen = await inLocale("es", "/", <CityControls />);
    await expect
      .element(screen.getByRole("link", { name: /Explora la ciudad/ }))
      .toHaveAttribute("href", "/lugar/catedral");
  });

  it("zooms the model in and out", async () => {
    const screen = await inLocale("en", "/en", <CityControls />);
    const view = screen.getByRole("group", { name: "View" });
    await view.getByRole("button", { name: "Zoom in" }).click();
    expect(useAppStore.getState().viewRequest).toEqual({ kind: "zoom-in", serial: 1 });
    await view.getByRole("button", { name: "Zoom out" }).click();
    expect(useAppStore.getState().viewRequest).toEqual({ kind: "zoom-out", serial: 2 });
  });

  it("explains how to move around the model", async () => {
    const screen = await inLocale("pt", "/pt", <CityControls />);
    await expect.element(screen.getByText("Arrasta · rodar")).toBeInTheDocument();
  });
});
