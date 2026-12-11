import { expect, test } from "@playwright/test";
import { lookAt, openModel } from "../helpers.ts";

const SCREENSHOT_TIMEOUT_MS = 120_000;

test.describe.configure({ timeout: 300_000 });

test("overview of the model", async ({ page }) => {
  await openModel(page);
  await expect(page).toHaveScreenshot("overview.png", {
    maxDiffPixelRatio: 0.01,
    timeout: SCREENSHOT_TIMEOUT_MS,
  });
});

test("walled town seen from the south east", async ({ page }) => {
  await openModel(page);
  await lookAt(page, { lat: 39.983, lon: -6.5364 }, 420, 260);
  await expect(page).toHaveScreenshot("walled-town.png", {
    maxDiffPixelRatio: 0.01,
    timeout: SCREENSHOT_TIMEOUT_MS,
  });
});
