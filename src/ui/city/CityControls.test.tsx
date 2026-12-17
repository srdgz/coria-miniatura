import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { CityControls } from "./CityControls.tsx";

afterEach(() => {
  useAppStore.setState({ viewRequest: null, categoryFilter: null, lifePaused: false, fiesta: false });
});

describe("CityControls", () => {
  it("starts the tour at the first place", async () => {
    const screen = await inLocale("es", "/", <CityControls />);
    await expect
      .element(screen.getByRole("link", { name: /Explora la ciudad/ }))
      .toHaveAttribute("href", "/lugar/catedral");
  });

  it("tells what the Sanjuanes are, with sources, only while they are on", async () => {
    const screen = await inLocale("es", "/", <CityControls />);
    await expect
      .element(screen.getByRole("button", { name: "Qué son los Sanjuanes" }))
      .not.toBeInTheDocument();
    useAppStore.setState({ fiesta: true });
    const more = screen.getByRole("button", { name: "Qué son los Sanjuanes" });
    await expect.element(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    const card = screen.getByRole("region", { name: "Los Sanjuanes" });
    await expect.element(card).toBeVisible();
    expect(card.element().textContent).toContain("cuatro cabestros");
    expect(
      card.element().querySelectorAll("a[target='_blank'][href^='https://turismocoria.es/sanjuan']"),
    ).toHaveLength(3);
    await card.getByRole("button", { name: "Cerrar" }).click();
    await expect.element(card).not.toBeInTheDocument();
    await expect.element(more).toHaveFocus();
    await more.click();
    await expect.element(card).toBeVisible();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await expect.element(card).not.toBeInTheDocument();
    await more.click();
    await userEvent.keyboard("{Escape}");
    await expect.element(card).not.toBeInTheDocument();
  });

  it("zooms the model in and out", async () => {
    const screen = await inLocale("en", "/en", <CityControls />);
    const view = screen.getByRole("group", { name: "View" });
    await view.getByRole("button", { name: "Zoom in" }).click();
    expect(useAppStore.getState().viewRequest).toEqual({ kind: "zoom-in", serial: 1 });
    await view.getByRole("button", { name: "Zoom out" }).click();
    expect(useAppStore.getState().viewRequest).toEqual({ kind: "zoom-out", serial: 2 });
  });

  it("pauses and resumes the life of the town", async () => {
    const screen = await inLocale("es", "/", <CityControls />);
    const pause = screen.getByRole("button", { name: "Pausar la vida" });
    await expect.element(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    await expect.element(pause).toHaveAttribute("aria-pressed", "true");
    await expect.element(pause).toHaveAttribute("title", "Reanudar la vida");
    expect(useAppStore.getState().lifePaused).toBe(true);
  });

  it("explains how to move around the model", async () => {
    const screen = await inLocale("pt", "/pt", <CityControls />);
    await expect.element(screen.getByText("Arrasta · rodar")).toBeInTheDocument();
  });
});
