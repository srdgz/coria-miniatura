import { expect, test } from "@playwright/test";
import { openModel } from "../helpers.ts";

test("overview of the model", async ({ page }) => {
  await openModel(page);
  await expect(page).toHaveScreenshot("overview.png", { maxDiffPixelRatio: 0.01 });
});
