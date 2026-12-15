import { page } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";
import { useAppStore } from "../../state/store.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { Legend } from "./Legend.tsx";

afterEach(() => {
  useAppStore.setState({ categoryFilter: null });
});

describe("Legend", () => {
  it("counts the places in each category", async () => {
    const screen = await inLocale("es", "/", <Legend />);
    await expect.element(screen.getByRole("heading", { name: "Leyenda de la ciudad" })).toBeVisible();
    const religious = screen.getByRole("button", { name: "Religioso" });
    await expect.element(religious).toBeVisible();
    expect(religious.element().textContent).toBe("Religioso03");
  });

  it("filters by one category at a time and tells the screen reader what is shown", async () => {
    const screen = await inLocale("es", "/", <Legend />);
    await expect.element(screen.getByRole("status")).toHaveTextContent("Se ven los 10 lugares.");
    const religious = screen.getByRole("button", { name: "Religioso" });
    await religious.click();
    await expect.element(religious).toHaveAttribute("aria-pressed", "true");
    await expect
      .element(screen.getByRole("status"))
      .toHaveTextContent("Se ven los lugares de la categoría Religioso: 3.");
    expect(useAppStore.getState().categoryFilter).toBe("religious");
    await religious.click();
    expect(useAppStore.getState().categoryFilter).toBeNull();
    await screen.getByRole("button", { name: "Plazas" }).click();
    await screen.getByRole("button", { name: "Todos" }).click();
    await expect
      .element(screen.getByRole("button", { name: "Todos" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  it("slides on a narrow screen, fading the edge that hides more, and reveals the chosen pill", async () => {
    await page.viewport(320, 700);
    const screen = await inLocale("es", "/", <Legend />);
    const list = screen.getByRole("list");
    await expect.element(list).toHaveAttribute("data-after", "true");
    await expect.element(list).toHaveAttribute("data-before", "false");
    const squares = screen.getByRole("button", { name: "Plazas" });
    await squares.click();
    await expect.poll(() => list.element().scrollLeft).toBeGreaterThan(0);
    await expect.element(list).toHaveAttribute("data-before", "true");
    const frame = list.element().getBoundingClientRect();
    await expect.poll(() => squares.element().getBoundingClientRect().right <= frame.right + 0.5).toBe(true);
    await page.viewport(1280, 900);
  });

  it("speaks the language of the page", async () => {
    const screen = await inLocale("en", "/en", <Legend />);
    await screen.getByRole("button", { name: "Engineering" }).click();
    await expect.element(screen.getByRole("status")).toHaveTextContent("Showing the Engineering places: 1.");
  });
});
