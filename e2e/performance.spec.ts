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
