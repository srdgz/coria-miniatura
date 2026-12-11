import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openModel } from "./helpers.ts";

test.describe("languages", () => {
  test("switches to English and Portuguese without redrawing the model", async ({ page }) => {
    await openModel(page);
    await page.locator("canvas").evaluate((canvas) => {
      canvas.dataset.kept = "true";
    });
    const nav = page.getByRole("navigation", { name: "Idioma" });

    await nav.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(page).toHaveTitle("Coria, the walled town, in miniature");
    await expect(page.getByRole("contentinfo")).toContainText("Map data © OpenStreetMap contributors");

    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Português" }).click();
    await expect(page).toHaveURL("/pt");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Coria, a cidade amuralhada, em miniatura",
    );

    await expect(page.locator('canvas[data-kept="true"]')).toHaveCount(1);
    await expect(page.locator('body[data-scene-ready="true"]')).toHaveCount(1);
  });

  for (const [path, lang, title] of [
    ["/en", "en-GB", "Coria, the walled town, in miniature"],
    ["/pt", "pt-PT", "Coria, a cidade amuralhada, em miniatura"],
  ] as const) {
    test(`opens ${path} directly in its language, with no accessibility violations`, async ({ page }) => {
      await openModel(page, path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test("shows the not found page in the language of the address", async ({ page }) => {
    await page.goto("/en/missing-street");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This street is not on the map");
    await page.getByRole("link", { name: "Back to the model" }).click();
    await expect(page).toHaveURL("/en");
  });
});

test.describe("language notice", () => {
  test.use({ locale: "pt-PT" });

  test("proposes Portuguese to a visitor whose browser is in Portuguese, and remembers the answer", async ({
    page,
  }) => {
    await openModel(page);
    await expect(page).toHaveURL("/?prueba");
    await page.getByRole("link", { name: "Ver em português" }).click();
    await expect(page).toHaveURL("/pt");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");

    await page.goto("/?prueba");
    await expect(page.getByRole("link", { name: "Ver em português" })).toBeVisible();
    await page.getByRole("navigation", { name: "Idioma" }).getByRole("link", { name: "Español" }).click();
    await page.goto("/?prueba");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver em português" })).toHaveCount(0);
  });
});
