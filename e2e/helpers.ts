import { expect, type Page } from "@playwright/test";

export async function openModel(page: Page, path = "/"): Promise<void> {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  const separator = path.includes("?") ? "&" : "?";
  await page.goto(`${path}${separator}prueba`);

  const ready = page.locator('body[data-scene-ready="true"]');
  const fallback = page.getByRole("alert");
  const reasons = () => (problems.length > 0 ? problems.join("\n") : "no console output");

  try {
    await expect(ready.or(fallback).first()).toBeAttached();
  } catch {
    throw new Error(`The scene never became ready:\n${reasons()}`);
  }

  if (await fallback.isVisible()) {
    throw new Error(`The scene fell back to the no WebGL message:\n${reasons()}`);
  }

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
