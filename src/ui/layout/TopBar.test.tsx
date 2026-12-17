import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { TopBar } from "./TopBar.tsx";

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  useAppStore.setState({ lighting: "day", openLandmark: null, viewRequest: null, fiesta: false });
  localStorage.removeItem("coria.fiesta");
});

describe("TopBar", () => {
  it("names the model and marks exploring the town as the current page", async () => {
    const screen = await inLocale("es", "/", <TopBar />);
    await expect
      .element(screen.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Coria, la ciudad amurallada, en miniatura");
    const nav = screen.getByRole("navigation", { name: "Principal" });
    await expect
      .element(nav.getByRole("link", { name: "Explorar la ciudad" }))
      .toHaveAttribute("aria-current", "page");
  });

  it("lists the eight places, numbered, in a dropdown that Escape closes", async () => {
    const screen = await inLocale("en", "/en", <TopBar />);
    const places = screen.getByRole("button", { name: "Places" });
    await expect.element(places).toHaveAttribute("aria-expanded", "false");
    await places.click();
    await expect.element(places).toHaveAttribute("aria-expanded", "true");
    const castle = screen.getByRole("link", { name: /Coria Castle.*Defensive/ });
    await expect.element(castle).toHaveAttribute("href", "/en/place/castle");
    await expect.element(screen.getByText("02", { exact: true })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(places).toHaveAttribute("aria-expanded", "false");
    await expect.element(places).toHaveFocus();
  });

  it("changes language from a dropdown that keeps the page", async () => {
    const screen = await inLocale("es", "/lugar/castillo", <TopBar />);
    const language = screen.getByRole("button", { name: /^es.*Idioma: Español$/ });
    await language.click();
    await expect
      .element(screen.getByRole("link", { name: "English" }))
      .toHaveAttribute("href", "/en/place/castle");
    await expect.element(screen.getByRole("link", { name: "Português" })).toHaveAttribute("lang", "pt-PT");
    await expect
      .element(screen.getByRole("link", { name: "Español" }))
      .toHaveAttribute("aria-current", "page");
  });

  it("switches between day and night", async () => {
    const screen = await inLocale("es", "/", <TopBar />);
    const night = screen.getByRole("button", { name: "Noche" });
    await expect.element(night).toHaveAttribute("aria-pressed", "false");
    await night.click();
    await expect.element(night).toHaveAttribute("aria-pressed", "true");
    expect(useAppStore.getState().lighting).toBe("night");
    const stored = JSON.parse(localStorage.getItem("coria.lighting") ?? "null") as {
      lighting: string;
      until: number;
    };
    expect(stored.lighting).toBe("night");
    expect(stored.until).toBeGreaterThan(Date.now());
    await screen.getByRole("button", { name: "Día" }).click();
    expect(useAppStore.getState().lighting).toBe("day");
  });

  it("turns the Sanjuanes on and off from the menu, and remembers the choice", async () => {
    const screen = await inLocale("es", "/", <TopBar />);
    const fiesta = screen.getByRole("button", { name: "San Juan", exact: true });
    await expect.element(fiesta).toHaveAttribute("aria-pressed", "false");
    await fiesta.click();
    await expect.element(fiesta).toHaveAttribute("aria-pressed", "true");
    await expect.element(fiesta).toHaveAttribute("title", "Volver a la maqueta de diario");
    expect(useAppStore.getState().fiesta).toBe(true);
    const stored = JSON.parse(localStorage.getItem("coria.fiesta") ?? "null") as {
      on: boolean;
      until: number;
    };
    expect(stored.on).toBe(true);
    expect(stored.until).toBeGreaterThan(Date.now());
    await fiesta.click();
    expect(useAppStore.getState().fiesta).toBe(false);
  });

  it("shows the time in Coria beside the light switch", async () => {
    const screen = await inLocale("en", "/en", <TopBar />);
    const clocks = screen.getByText(/^\d{2}:\d{2}$/);
    expect(clocks.elements()).toHaveLength(2);
    expect(clocks.elements().filter((clock) => clock.checkVisibility())).toHaveLength(1);
    await expect.element(screen.getByText("Time in Coria:").first()).toBeInTheDocument();
  });

  it("asks the model to go back to the starting view", async () => {
    const screen = await inLocale("es", "/", <TopBar />);
    await screen.getByRole("button", { name: "Volver a la vista inicial" }).click();
    expect(useAppStore.getState().viewRequest?.kind).toBe("reset");
  });

  it("links to the about page and, once there, offers the way back to the model", async () => {
    const home = await inLocale("pt", "/pt", <TopBar />);
    await expect.element(home.getByRole("link", { name: "Sobre" })).toHaveAttribute("href", "/pt/sobre");
    await home.unmount();
    const about = await inLocale("pt", "/pt/sobre", <TopBar />);
    await expect.element(about.getByRole("link", { name: "Sobre" })).toHaveAttribute("aria-current", "page");
    await expect.element(about.getByRole("link", { name: /Voltar/ })).toHaveAttribute("href", "/pt");
  });

  it("folds the navigation into a menu button on a narrow screen", async () => {
    await page.viewport(390, 800);
    const screen = await inLocale("es", "/", <TopBar />);
    const menu = screen.getByRole("button", { name: "Menú" });
    await expect.element(menu).toHaveAttribute("aria-expanded", "false");
    const nav = document.getElementById(menu.element().getAttribute("aria-controls") ?? "");
    expect(nav === null ? "missing" : getComputedStyle(nav).display).toBe("none");
    await menu.click();
    await expect.element(menu).toHaveAttribute("aria-expanded", "true");
    await expect.element(screen.getByRole("navigation", { name: "Principal" })).toBeVisible();
  });

  it("closes the menu on a tap outside it, with Escape, and on leaving the page", async () => {
    await page.viewport(390, 800);
    const screen = await inLocale("es", "/", <TopBar />);
    const menu = screen.getByRole("button", { name: "Menú" });
    await menu.click();
    await expect.element(menu).toHaveAttribute("aria-expanded", "true");
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await expect.element(menu).toHaveAttribute("aria-expanded", "false");
    await menu.click();
    await userEvent.keyboard("{Escape}");
    await expect.element(menu).toHaveAttribute("aria-expanded", "false");
    await expect.element(menu).toHaveFocus();
    await menu.click();
    await screen.getByRole("link", { name: "Acerca de" }).click();
    await expect.element(menu).toHaveAttribute("aria-expanded", "false");
    await screen.getByRole("link", { name: /Volver a la ciudad/ }).click();
    await expect.element(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("offers a way back to the town while a place is open", async () => {
    useAppStore.setState({ openLandmark: "castle" });
    const screen = await inLocale("en", "/en/place/castle", <TopBar />);
    await expect
      .element(screen.getByRole("link", { name: /Back to the town/ }))
      .toHaveAttribute("href", "/en");
    await expect.element(screen.getByRole("link", { name: "Explore the town" })).not.toBeInTheDocument();
  });
});
