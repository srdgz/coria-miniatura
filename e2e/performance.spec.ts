import { expect, test } from "@playwright/test";
import { openModel, renderStats } from "./helpers.ts";

const MAX_DRAW_CALLS = 150;

test("keeps the overview under the draw call budget", async ({ page }) => {
  await openModel(page);
  const stats = await renderStats(page);
  expect(stats.calls).toBeGreaterThan(0);
  expect(stats.calls).toBeLessThan(MAX_DRAW_CALLS);
});
