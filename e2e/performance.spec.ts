import { expect, test } from "@playwright/test";
import { openModel, renderStats } from "./helpers.ts";

const MAX_DRAW_CALLS = 150;
const MAX_TRIANGLES = 500_000;

test("keeps the overview under the draw call and triangle budgets", async ({ page }) => {
  await openModel(page);
  const stats = await renderStats(page);
  expect(stats.calls).toBeGreaterThan(0);
  expect(stats.calls).toBeLessThan(MAX_DRAW_CALLS);
  expect(stats.triangles).toBeLessThan(MAX_TRIANGLES);
});

test("falls back to flat shading without hatching when the device is slow", async ({ page }) => {
  await openModel(page);
  const materials = () =>
    page.evaluate(() => {
      const hooks = window.__coria;
      if (!hooks?.materials) throw new Error("Test hooks are not exposed");
      return hooks.materials();
    });
  expect(await materials()).toContain("MeshStandardMaterial");
  await page.evaluate(() => {
    window.__coria?.setQuality?.("flat");
  });
  await expect.poll(materials).toEqual(["MeshBasicMaterial", "MeshToonMaterial"]);
  const stats = await renderStats(page);
  expect(stats.calls).toBeGreaterThan(0);
});
