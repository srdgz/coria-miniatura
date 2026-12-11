import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { groundAt, openModel } from "./helpers.ts";

test.describe("model page", () => {
  test("draws the model and hides the loading message", async ({ page }) => {
    await openModel(page);
    await expect(page).toHaveTitle("Coria, la ciudad amurallada, en miniatura");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Coria, la ciudad amurallada, en miniatura",
    );
    await expect(page.getByRole("img", { name: "Maqueta 3D del recinto amurallado de Coria" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByText("Dibujando Coria…")).toHaveCount(0);
  });

  test("sets the walled town on its hill, about 40 m above the medieval bridge", async ({ page }) => {
    await openModel(page);
    const cathedral = await groundAt(page, { lat: 39.98202, lon: -6.53715 });
    const bridge = await groundAt(page, { lat: 39.9805353, lon: -6.5370022 });
    expect(cathedral - bridge).toBeGreaterThan(36);
    expect(cathedral - bridge).toBeLessThan(44);
  });

  test("shows the map and terrain credits", async ({ page }) => {
    await openModel(page);
    await expect(page.getByRole("contentinfo")).toContainText("OpenStreetMap");
    await expect(page.getByRole("contentinfo")).toContainText("Instituto Geográfico Nacional");
  });

  test("has no accessibility violations", async ({ page }) => {
    await openModel(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("falls back to an explanation without WebGL", async ({ page }) => {
    await page.goto("/?sinwebgl");
    await expect(page.getByRole("alert")).toContainText("Tu navegador no puede mostrar la maqueta");
    await expect(page.locator("canvas")).toHaveCount(0);
  });
});

test.describe("not found page", () => {
  test("offers a way back to the model", async ({ page }) => {
    await page.goto("/calle-que-no-existe");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta calle no aparece en el plano");
    await page.getByRole("link", { name: "Volver a la maqueta" }).click();
    await expect(page).toHaveURL("/");
  });
});
