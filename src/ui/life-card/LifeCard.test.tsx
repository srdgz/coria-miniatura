import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Resident } from "../../domain/life/residents.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { useAppStore } from "../../state/store.ts";
import { CityControls } from "../city/CityControls.tsx";
import { inLocale } from "../i18n/inLocale.tsx";

const residents: Resident[] = [
  { kind: "walker", index: 0, seed: 3, place: "castle", speed: 1.25, distance: (time) => time * 1.25 },
  { kind: "stork", index: 4, seed: 1, place: "cathedral", speed: 9, distance: (time) => time * 9 },
];

beforeEach(async () => {
  await page.viewport(1280, 900);
  lifeClock.seconds = 400;
  useAppStore.setState({ residents });
});

afterEach(() => {
  useAppStore.setState({
    residents: [],
    selectedLife: null,
    following: false,
    lifePaused: false,
    openLandmark: null,
  });
  lifeClock.seconds = 0;
});

describe("LifeCard", () => {
  it("meets a neighbour from the keyboard and tells where they are going", async () => {
    useAppStore.setState({ residents: [residents[0] as Resident] });
    const screen = await inLocale("es", "/", <CityControls />);
    const meet = screen.getByRole("button", { name: "Conoce a un vecino" });
    await meet.click();
    const card = screen.getByRole("region", { name: "Habitante de Coria" });
    await expect.element(card.getByRole("heading", { name: "Paco" })).toHaveFocus();
    await expect.element(card.getByText(/^Paseante/)).toBeVisible();
    await expect.element(card.getByText("Castillo de Coria")).toBeVisible();
    await expect.element(card.getByText("500 m")).toBeVisible();
    await expect.element(card.getByText("4,5 km/h")).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /Explora la ciudad/ })).not.toBeInTheDocument();
  });

  it("follows, switches to someone else and closes with Escape back to the meet button", async () => {
    const screen = await inLocale("en", "/en", <CityControls />);
    const meet = screen.getByRole("button", { name: "Meet a neighbour" });
    await meet.click();
    const card = screen.getByRole("region", { name: "Coria resident" });
    const first = useAppStore.getState().selectedLife;
    const follow = card.getByRole("button", { name: "Follow" });
    await expect.element(follow).toHaveAttribute("aria-pressed", "false");
    await follow.click();
    await expect.element(follow).toHaveAttribute("aria-pressed", "true");
    expect(useAppStore.getState().following).toBe(true);
    await card.getByRole("button", { name: "Someone else" }).click();
    expect(useAppStore.getState().selectedLife).not.toEqual(first);
    expect(useAppStore.getState().following).toBe(false);
    await userEvent.keyboard("f");
    expect(useAppStore.getState().following).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.element(card).not.toBeInTheDocument();
    expect(useAppStore.getState().selectedLife).toBeNull();
    await expect.element(screen.getByRole("button", { name: "Meet a neighbour" })).toHaveFocus();
  });

  it("names the stork, its nest and how far it has flown", async () => {
    useAppStore.setState({ selectedLife: { kind: "stork", index: 4 } });
    const screen = await inLocale("pt", "/pt", <CityControls />);
    const card = screen.getByRole("region", { name: "Habitante de Coria" });
    await expect.element(card.getByRole("heading", { name: "Bruno" })).toBeVisible();
    await expect.element(card.getByText("Ninho")).toBeVisible();
    await expect.element(card.getByText("Voou")).toBeVisible();
    await expect.element(card.getByText("3,6 km")).toBeVisible();
  });

  it("clears the neighbour when a place opens", () => {
    useAppStore.setState({ selectedLife: { kind: "walker", index: 0 }, following: true });
    useAppStore.getState().setOpenLandmark("castle");
    expect(useAppStore.getState().selectedLife).toBeNull();
    expect(useAppStore.getState().following).toBe(false);
  });
});
