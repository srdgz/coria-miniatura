import { useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { photosOf } from "../../data/photos.ts";
import { UNCOVERED, useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { LandmarkPanel } from "./LandmarkPanel.tsx";

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

afterEach(() => {
  useAppStore.setState({ exploring: false, coveredView: UNCOVERED });
});

describe("LandmarkPanel", () => {
  it("names the place, its category and where it stands in the tour", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/castillo",
      <LandmarkPanel id="castle" photos={photosOf("castle")} />,
    );
    await expect.element(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Castillo de Coria");
    await expect.element(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    await expect.element(screen.getByText("Defensivo")).toBeVisible();
    await expect.element(screen.getByText("02 / 08")).toBeVisible();
    await expect.element(screen.getByText("Lugar 02 de 08")).toBeInTheDocument();
  });

  it("walks to the previous and next places and closes back to the model", async () => {
    const screen = await inLocale(
      "en",
      "/en/place/cathedral",
      <LandmarkPanel id="cathedral" photos={photosOf("cathedral")} />,
    );
    const tour = screen.getByRole("navigation", { name: "Tour of the places" });
    await expect.element(tour.getByRole("link").first()).toHaveAttribute("href", "/en/place/santiago-church");
    await expect.element(tour.getByRole("link").last()).toHaveAttribute("href", "/en/place/castle");
    await expect
      .element(screen.getByRole("link", { name: "Close the place card" }))
      .toHaveAttribute("href", "/en");
  });

  it("points the way on OpenStreetMap in a new tab, and says so", async () => {
    const screen = await inLocale(
      "pt",
      "/pt/local/ponte-medieval",
      <LandmarkPanel id="medieval-bridge" photos={photosOf("medieval-bridge")} />,
    );
    const directions = screen.getByRole("link", { name: "Como chegar (abre num novo separador)" });
    await expect.element(directions).toHaveAttribute("target", "_blank");
    expect(directions.element().getAttribute("href")).toMatch(/^https:\/\/www\.openstreetmap\.org\//);
  });

  it("tells the story of the place with its period, three facts and the sources at the end", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/carcel-real",
      <LandmarkPanel id="royal-jail" photos={photosOf("royal-jail")} />,
    );
    await expect.element(screen.getByText(/Siglo XVII/)).toBeVisible();
    await expect.element(screen.getByText(/Funcionó como prisión hasta 1981/)).toBeVisible();
    const facts = screen.getByRole("heading", { name: "Datos destacados" }).element().nextElementSibling;
    expect([...(facts?.querySelectorAll("li") ?? [])].map((item) => item.textContent)).toEqual([
      "Terminada en 1686",
      "Prisión hasta 1981",
      "Museo desde 1999",
    ]);
    const source = screen.getByRole("link", {
      name: /Museo de la Cárcel Real \(se abre en una pestaña nueva\)/,
    });
    await expect
      .element(source)
      .toHaveAttribute("href", "https://es.wikipedia.org/wiki/Museo_de_la_C%C3%A1rcel_Real");
  });

  it("shows each photo with its description, author, licence and a link to the original", async () => {
    const screen = await inLocale(
      "en",
      "/en/place/medieval-bridge",
      <LandmarkPanel id="medieval-bridge" photos={photosOf("medieval-bridge")} />,
    );
    const photo = screen.getByRole("img", { name: "The bridge among vegetable gardens, seen from above" });
    await expect.element(photo).toHaveAttribute("loading", "lazy");
    await expect.element(screen.getByText(/Photo: Miguel Martín Calles/)).toBeInTheDocument();
    await expect
      .element(screen.getByRole("link", { name: "CC BY-SA 4.0 (opens in a new tab)" }).first())
      .toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0");
    await expect
      .element(
        screen.getByRole("link", { name: "Original on Wikimedia Commons (opens in a new tab)" }).last(),
      )
      .toHaveAttribute("href", expect.stringMatching(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/));
  });

  it("explores the place up close until pressed again", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <LandmarkPanel id="cathedral" photos={photosOf("cathedral")} />,
    );
    const explore = screen.getByRole("button", { name: "Explorar de cerca" });
    await explore.click();
    await expect.element(explore).toHaveAttribute("aria-pressed", "true");
    expect(useAppStore.getState().exploring).toBe(true);
    await explore.click();
    expect(useAppStore.getState().exploring).toBe(false);
  });

  it("closes with Escape", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <>
        <LandmarkPanel id="cathedral" photos={photosOf("cathedral")} />
        <Where />
      </>,
    );
    await expect.element(screen.getByTestId("where")).toHaveTextContent("/lugar/catedral");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => screen.getByTestId("where").element().textContent).toBe("/");
  });

  it("tells the model how much of the screen it covers, and gives it back when it closes", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <LandmarkPanel id="cathedral" photos={photosOf("cathedral")} />,
    );
    const covered = useAppStore.getState().coveredView;
    expect(covered.right + covered.bottom).toBeGreaterThan(0);
    await screen.unmount();
    expect(useAppStore.getState().coveredView).toEqual(UNCOVERED);
  });
});
