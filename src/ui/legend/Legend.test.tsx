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
    await expect.element(screen.getByRole("status")).toHaveTextContent("Se ven los 8 lugares.");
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

  it("speaks the language of the page", async () => {
    const screen = await inLocale("en", "/en", <Legend />);
    await screen.getByRole("button", { name: "Engineering" }).click();
    await expect.element(screen.getByRole("status")).toHaveTextContent("Showing the Engineering places: 1.");
  });
});
