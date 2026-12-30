import { expect, test, type Page } from "@playwright/test";
import { openModel } from "./helpers.ts";

async function overflowsSideways(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
}

async function overlaps(page: Page, first: string, second: string): Promise<boolean> {
  return page.evaluate(
    ([a, b]) => {
      const one = document.querySelector(a)?.getBoundingClientRect();
      const two = document.querySelector(b)?.getBoundingClientRect();
      if (one === undefined || two === undefined) throw new Error("Missing element");
      return one.left < two.right && two.left < one.right && one.top < two.bottom && two.top < one.bottom;
    },
    [first, second] as const,
  );
}

test.describe("layout", () => {
  test.beforeEach(({ browserName, isMobile }) => {
    test.skip(browserName !== "chromium" || isMobile, "Layout is measured once, in desktop Chromium");
  });

  for (const path of ["/", "/lugar/catedral"]) {
    test(`fits 320 px without scrolling sideways or covering Coria on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await openModel(page, path);
      expect(await overflowsSideways(page)).toBe(false);
      const town = "header h1 > span:first-child";
      await expect(page.locator(town)).toBeVisible();
      expect(await overlaps(page, town, "header > div:last-of-type")).toBe(false);
      if (path !== "/") expect(await overlaps(page, town, "header a[href='/']")).toBe(false);
    });
  }

  for (const path of ["/", "/lugar/catedral"]) {
    test(`opens a language menu no wider than it needs, inside the screen, on ${path}`, async ({ page }) => {
      await openModel(page, path);
      const languages = page.getByRole("navigation", { name: "Idioma" });
      await languages.getByRole("button").click();
      for (const width of [320, 360, 393, 744, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const menu = await languages.locator("div[data-align]").boundingBox();
        if (menu === null) throw new Error("The language menu is closed");
        expect(menu.x).toBeGreaterThanOrEqual(0);
        expect(menu.x + menu.width).toBeLessThanOrEqual(width);
        expect(menu.width).toBeLessThan(200);
      }
    });
  }

  test("keeps working with the browser zoomed to 200 %", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await openModel(page, "/lugar/catedral");
    expect(await overflowsSideways(page)).toBe(false);
    await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /Volver a la ciudad/ })).toBeVisible();
  });

  test("puts the place page beside the model on a phone held sideways", async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 360 });
    await openModel(page, "/lugar/catedral");
    const card = await page.getByRole("heading", { level: 2 }).boundingBox();
    if (card === null) throw new Error("The place has no title");
    expect(card.x + card.width).toBeLessThan(740 * 0.6);
  });
});
