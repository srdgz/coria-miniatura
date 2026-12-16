import { appendFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openModel, renderStats } from "./helpers.ts";

const MAX_DRAW_CALLS = 150;
const MAX_TRIANGLES = 500_000;
const MAX_FRAME_MS = 1500;
const SAMPLED_FRAMES = 30;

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

test("records how long a frame of the Catedral takes on a phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "pixel", "Measured once, on the Pixel 7");
  await openModel(page, "/lugar/catedral?fps");
  const frames = await page.evaluate(async (count) => {
    const times: number[] = [];
    await new Promise<void>((resolve) => {
      const tick = (time: number) => {
        times.push(time);
        if (times.length > count) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    return times.slice(1).map((time, index) => time - (times[index] ?? time));
  }, SAMPLED_FRAMES);
  const sorted = [...frames].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
  const worst = sorted.at(-1) ?? Number.NaN;
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary !== undefined)
    appendFileSync(
      summary,
      `### Frame cost\n\nCatedral on the emulated Pixel 7: median ${median.toFixed(0)} ms, worst ${worst.toFixed(0)} ms over ${String(frames.length)} frames (limit ${String(MAX_FRAME_MS)} ms).\n`,
    );
  testInfo.annotations.push({ type: "frame cost", description: `${median.toFixed(0)} ms` });
  expect(median).toBeLessThan(MAX_FRAME_MS);
});
