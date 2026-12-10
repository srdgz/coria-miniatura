import { expect, test } from "@playwright/test";
import { lookAt, openModel } from "../helpers.ts";

test("overview of the model", async ({ page }) => {
  await openModel(page);
  await expect(page).toHaveScreenshot("overview.png", { maxDiffPixelRatio: 0.01 });
});

test("walled town seen from the south east", async ({ page }) => {
  await openModel(page);
  await lookAt(page, { lat: 39.983, lon: -6.5364 }, 420, 260);
  await expect(page).toHaveScreenshot("walled-town.png", { maxDiffPixelRatio: 0.01 });
});
