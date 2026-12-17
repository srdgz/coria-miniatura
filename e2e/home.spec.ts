import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cameraState, groundAt, nightLevel, openModel, transitionsSettled } from "./helpers.ts";

test.describe("model page", () => {
  test("draws the model and hides the loading message", async ({ page }) => {
    await openModel(page);
    await expect(page).toHaveTitle("Coria, la ciudad amurallada, en miniatura");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Coria, la ciudad amurallada, en miniatura",
    );
    await expect(
      page.getByRole("application", { name: "Maqueta 3D del recinto amurallado de Coria" }),
    ).toBeVisible();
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
    await transitionsSettled(page);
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

  test("pauses and resumes the life of the town", async ({ page }) => {
    await openModel(page);
    const pause = page.getByRole("button", { name: "Pausar la vida" });
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    await expect(pause).toHaveAttribute("aria-pressed", "true");
    await expect(pause).toHaveAttribute("title", "Reanudar la vida");
  });

  test("downloads the sounds only once turned on, and remembers the choice", async ({ page }) => {
    const clips = new Set<string>();
    page.on("request", (request) => {
      const name = /\/(strike|peal|storks|river|crowd)[^/]*\.mp3$/.exec(request.url())?.[1];
      if (name !== undefined) clips.add(name);
    });
    const sound = page.getByRole("button", { name: "Sonido ambiente" });
    const reach = async () => {
      if (await sound.isVisible()) return;
      await page.getByRole("button", { name: "Menú" }).click();
    };
    await openModel(page);
    await reach();
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    expect([...clips]).toEqual([]);
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    await expect(sound).toHaveAttribute("title", "Silenciar");
    const playable = await page.evaluate(() => typeof AudioContext !== "undefined");
    await expect.poll(() => clips.size).toBe(playable ? 5 : 0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    await openModel(page);
    await reach();
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "false");
  });

  for (const [path, label, more, title] of [
    ["/", "San Juan", "Qué son los Sanjuanes", "Los Sanjuanes"],
    ["/en", "San Juan", "What the San Juan festival is", "The San Juan festival"],
    ["/pt", "São João", "O que são as festas de São João", "As festas de São João"],
  ] as const) {
    test(`dresses the town for the Sanjuanes and tells what they are, at ${path}`, async ({ page }) => {
      await openModel(page, path);
      const fiesta = page.getByRole("button", { name: label, exact: true });
      if (!(await fiesta.isVisible())) await page.getByRole("button", { name: /^(Menú|Menu)$/ }).click();
      await expect(fiesta).toHaveAttribute("aria-pressed", "false");
      await fiesta.click();
      await expect(page.locator("button[aria-pressed='true']", { hasText: label })).toHaveCount(1);
      await page.getByRole("button", { name: more }).click();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.locator("a[target='_blank'][href^='https://turismocoria.es/sanjuan']")).toHaveCount(
        3,
      );
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
      await openModel(page, path);
      await expect(page.getByRole("button", { name: more })).toBeVisible();
    });
  }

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
