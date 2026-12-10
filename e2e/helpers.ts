import { expect, type Page } from "@playwright/test";

export async function openModel(page: Page, path = "/"): Promise<void> {
  const separator = path.includes("?") ? "&" : "?";
  await page.goto(`${path}${separator}prueba`);
  await expect(page.locator("body")).toHaveAttribute("data-scene-ready", "true");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

export async function renderStats(page: Page) {
  return page.evaluate(() => {
    const stats = window.__coria?.renderStats;
    if (!stats) throw new Error("Test hooks are not exposed");
    return stats();
  });
}
