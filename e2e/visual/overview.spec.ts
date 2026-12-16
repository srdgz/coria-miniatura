import { devices, expect, test } from "@playwright/test";
import { lookAt, nightLevel, openModel, transitionsSettled } from "../helpers.ts";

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

test("overview of the model at night", async ({ page }) => {
  await openModel(page);
  await page.getByRole("button", { name: "Noche" }).click();
  await expect.poll(() => nightLevel(page)).toBe(1);
  await transitionsSettled(page);
  await expect(page).toHaveScreenshot("overview-night.png", {
    maxDiffPixelRatio: 0.01,
    timeout: SCREENSHOT_TIMEOUT_MS,
  });
});

test("overview of the model in the Sanjuanes", async ({ page }) => {
  await openModel(page);
  await page.getByRole("button", { name: "Sanjuanes", exact: true }).click();
  await transitionsSettled(page);
  await expect(page).toHaveScreenshot("overview-sanjuanes.png", {
    maxDiffPixelRatio: 0.01,
    timeout: SCREENSHOT_TIMEOUT_MS,
  });
});

test("Catedral open beside the model", async ({ page }) => {
  await openModel(page, "/lugar/catedral");
  await transitionsSettled(page);
  await expect(page).toHaveScreenshot("cathedral.png", {
    maxDiffPixelRatio: 0.01,
    timeout: SCREENSHOT_TIMEOUT_MS,
  });
});

test.describe("on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  test("overview of the model on a Pixel 7", async ({ page }) => {
    await openModel(page);
    await transitionsSettled(page);
    await expect(page).toHaveScreenshot("overview-pixel.png", {
      maxDiffPixelRatio: 0.01,
      timeout: SCREENSHOT_TIMEOUT_MS,
    });
  });
});
