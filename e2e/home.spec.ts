import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cameraState, groundAt, nightLevel, openModel } from "./helpers.ts";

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

  test("turns the model to night and back, and remembers the choice", async ({ page }) => {
    await openModel(page);
    expect(await nightLevel(page)).toBe(0);
    await page.getByRole("button", { name: "Noche" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-lighting", "night");
    await expect.poll(() => nightLevel(page)).toBe(1);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    await openModel(page);
    await expect(page.getByRole("button", { name: "Noche" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Día" }).click();
    await expect.poll(() => nightLevel(page)).toBe(0);
  });

  test("tells the time in Coria and turns to night after sunset on its own", async ({ page }) => {
    await openModel(page, "/?hora=2026-12-21T19:30:00Z");
    await expect(page.getByText("20:30", { exact: true }).locator("visible=true")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-lighting", "night");
    await expect(page.getByRole("button", { name: "Noche" })).toHaveAttribute("aria-pressed", "true");
  });

  test("meets a neighbour from the keyboard, follows them and pauses the town", async ({ page }) => {
    await openModel(page);
    const start = await cameraState(page);
    const meet = page.getByRole("button", { name: "Conoce a un vecino" });
    await meet.focus();
    await page.keyboard.press("Enter");
    const card = page.getByRole("region", { name: "Habitante de Coria" });
    await expect(card).toBeVisible();
    await expect(card.getByRole("heading", { level: 2 })).toBeFocused();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    await card.getByRole("button", { name: "Seguir" }).click();
    await expect(card.getByRole("button", { name: "Seguir" })).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(async () => {
        const camera = await cameraState(page);
        return Math.hypot(...camera.target.map((value, index) => value - (start.target[index] ?? 0)));
      })
      .toBeGreaterThan(5);
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await expect(meet).toBeFocused();
    const pause = page.getByRole("button", { name: "Pausar la vida" });
    await pause.click();
    await expect(pause).toHaveAttribute("aria-pressed", "true");
  });

  test("zooms in and out and goes back to the starting view", async ({ page }) => {
    await openModel(page);
    const span = async () => {
      const camera = await cameraState(page);
      return Math.hypot(...camera.position.map((value, index) => value - (camera.target[index] ?? 0)));
    };
    const start = await span();
    await page.getByRole("button", { name: "Acercar" }).click();
    await expect.poll(span).toBeLessThan(start * 0.9);
    await page.getByRole("button", { name: "Alejar" }).click();
    await page.getByRole("button", { name: "Alejar" }).click();
    await expect.poll(span).toBeGreaterThan(start);
    await page.getByRole("button", { name: "Volver a la vista inicial" }).click();
    await expect.poll(span).toBeCloseTo(start, 0);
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
