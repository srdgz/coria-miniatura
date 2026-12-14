import { expect, test } from "@playwright/test";
import { cameraDistance, cameraState, loseContext, openModel } from "./helpers.ts";

test.describe("camera", () => {
  test("moves with the arrows and WASD and zooms with plus and minus once the model has focus", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Phones have no keyboard");
    await openModel(page);
    const model = page.getByRole("application", { name: "Maqueta 3D del recinto amurallado de Coria" });
    await model.focus();
    const start = await cameraState(page);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("d");
    await expect.poll(async () => (await cameraState(page)).target).not.toEqual(start.target);
    const before = cameraDistance(await cameraState(page));
    await page.keyboard.press("+");
    await expect.poll(async () => cameraDistance(await cameraState(page))).toBeLessThan(before);
    const closer = cameraDistance(await cameraState(page));
    await page.keyboard.press("-");
    await expect.poll(async () => cameraDistance(await cameraState(page))).toBeGreaterThan(closer);
  });

  test("centres on the point under a double click", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phones centre with a double tap");
    await openModel(page);
    const start = await cameraState(page);
    const box = await page.locator("canvas").boundingBox();
    if (box === null) throw new Error("The canvas has no size");
    await page.mouse.dblclick(box.x + box.width * 0.42, box.y + box.height * 0.58);
    await expect.poll(async () => (await cameraState(page)).target).not.toEqual(start.target);
  });

  test("comes back with the same view after losing the WebGL context", async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await openModel(page, "/lugar/catedral");
    const before = await cameraState(page);
    await loseContext(page, 500);
    await expect(page.locator('body[data-scene-ready="true"]')).toBeAttached();
    expect(await cameraState(page)).toEqual(before);
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("offers to try again when the WebGL context does not come back", async ({ page }) => {
    await openModel(page);
    await loseContext(page, null);
    const retry = page.getByRole("button", { name: "Reintentar" });
    await expect(retry).toBeVisible({ timeout: 10_000 });
    await retry.click();
    await expect(page.locator('body[data-scene-ready="true"]')).toBeAttached({ timeout: 90_000 });
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
});
