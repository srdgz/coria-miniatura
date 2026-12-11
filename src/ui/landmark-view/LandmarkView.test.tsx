import { useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { photosOf } from "../../data/photos.ts";
import { UNCOVERED, useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { LandmarkView } from "./LandmarkView.tsx";

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  useAppStore.setState({ exploring: false, coveredView: UNCOVERED });
});

describe("LandmarkView", () => {
  it("opens with the name of the place in large type, its category and its place in the tour", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/castillo",
      <LandmarkView id="castle" photos={photosOf("castle")} />,
    );
    const title = screen.getByRole("heading", { level: 2, name: "Castillo de Coria" });
    await expect.element(title).toHaveFocus();
    await expect.element(screen.getByText("Defensivo").first()).toBeVisible();
    await expect.element(screen.getByText("02 / 08")).toBeVisible();
    await expect.element(screen.getByText("Lugar 02 de 08")).toBeInTheDocument();
    await expect.element(screen.getByText(/Siglo XV$/)).toBeVisible();
  });

  it("leads with the first sentence and tells the rest of the story in the history chapter", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/carcel-real",
      <LandmarkView id="royal-jail" photos={photosOf("royal-jail")} />,
    );
    const history = screen.getByRole("region", { name: "Historia" });
    await expect.element(history.getByText(/Funcionó como prisión hasta 1981/)).toBeInTheDocument();
    const facts = screen.getByRole("region", { name: "Datos destacados" });
    expect([...facts.element().querySelectorAll("li")].map((item) => item.textContent.slice(2))).toEqual([
      "Terminada en 1686",
      "Prisión hasta 1981",
      "Museo desde 1999",
    ]);
  });

  it("lists the other seven places by distance and links each one", async () => {
    const screen = await inLocale(
      "en",
      "/en/place/cathedral",
      <LandmarkView id="cathedral" photos={photosOf("cathedral")} />,
    );
    const location = screen.getByRole("region", { name: "Location" });
    const rows = [...location.element().querySelectorAll("ol li")];
    expect(rows).toHaveLength(7);
    const metres = rows.map((row) => Number(/(\d+) m/.exec(row.textContent)?.[1]));
    expect(metres).toEqual([...metres].sort((a, b) => a - b));
    const more = screen.getByRole("region", { name: "Explore more" });
    expect(more.element().querySelectorAll("ul a")).toHaveLength(7);
    await expect
      .element(more.getByRole("link", { name: /Coria Castle/ }).first())
      .toHaveAttribute("href", "/en/place/castle");
  });

  it("walks to the previous and next places and goes back to the town", async () => {
    const screen = await inLocale(
      "en",
      "/en/place/cathedral",
      <LandmarkView id="cathedral" photos={photosOf("cathedral")} />,
    );
    const tour = screen.getByRole("navigation", { name: "Tour of the places" });
    await expect.element(tour.getByRole("link").first()).toHaveAttribute("href", "/en/place/santiago-church");
    await expect.element(tour.getByRole("link").last()).toHaveAttribute("href", "/en/place/castle");
    await expect
      .element(screen.getByRole("link", { name: /Back to the town/ }))
      .toHaveAttribute("href", "/en");
  });

  it("opens maps, licences, originals and sources in a new tab, and says so", async () => {
    const screen = await inLocale(
      "en",
      "/en/place/medieval-bridge",
      <LandmarkView id="medieval-bridge" photos={photosOf("medieval-bridge")} />,
    );
    const directions = screen.getByRole("link", { name: /Directions.*\(opens in a new tab\)/ });
    await expect.element(directions).toHaveAttribute("target", "_blank");
    expect(directions.element().getAttribute("href")).toMatch(/^https:\/\/www\.openstreetmap\.org\//);
    const photo = screen.getByRole("img", { name: "The bridge among vegetable gardens, seen from above" });
    await expect.element(photo).toHaveAttribute("loading", "lazy");
    await expect.element(screen.getByText(/Photo: Miguel Martín Calles/)).toBeInTheDocument();
    await expect
      .element(screen.getByRole("link", { name: "CC BY-SA 4.0 (opens in a new tab)" }).first())
      .toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0");
    const sources = screen.getByRole("region", { name: "Sources" });
    expect(sources.element().querySelectorAll("ol a[target='_blank']").length).toBeGreaterThan(0);
  });

  it("explores the place up close until pressed again", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <LandmarkView id="cathedral" photos={photosOf("cathedral")} />,
    );
    const explore = screen.getByRole("button", { name: "Explorar de cerca" });
    await explore.click();
    await expect.element(explore).toHaveAttribute("aria-pressed", "true");
    expect(useAppStore.getState().exploring).toBe(true);
    await explore.click();
    expect(useAppStore.getState().exploring).toBe(false);
  });

  it("jumps between chapters from the side dots", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <LandmarkView id="cathedral" photos={photosOf("cathedral")} />,
    );
    const chapters = screen.getByRole("navigation", { name: "Capítulos" });
    expect(chapters.element().querySelectorAll("button")).toHaveLength(7);
    await expect.element(chapters.getByRole("button", { name: "Fuentes" })).toBeInTheDocument();
  });

  it("goes back to the town with Escape", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <>
        <LandmarkView id="cathedral" photos={photosOf("cathedral")} />
        <Where />
      </>,
    );
    await expect.element(screen.getByTestId("where")).toHaveTextContent("/lugar/catedral");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => screen.getByTestId("where").element().textContent).toBe("/");
  });

  it("tells the model how much of the screen the text covers, and gives it back when it closes", async () => {
    const screen = await inLocale(
      "es",
      "/lugar/catedral",
      <LandmarkView id="cathedral" photos={photosOf("cathedral")} />,
    );
    const covered = useAppStore.getState().coveredView;
    expect(covered.left + covered.bottom).toBeGreaterThan(0);
    await screen.unmount();
    expect(useAppStore.getState().coveredView).toEqual(UNCOVERED);
  });
});
