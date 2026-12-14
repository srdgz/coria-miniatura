import { expect, test, type Page } from "@playwright/test";
import { azimuth, cameraDistance, cameraState, markerAt, markerGroups, openModel } from "./helpers.ts";

type Point = { x: number; y: number };

async function touchPath(page: Page, paths: readonly (readonly Point[])[]): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const steps = paths[0]?.length ?? 0;
  const at = (step: number) => paths.map((path, id) => ({ ...(path[step] as Point), id }));
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let step = 1; step < steps; step += 1)
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(step) });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
}

function line(from: Point, to: Point, steps = 12): Point[] {
  return Array.from({ length: steps + 1 }, (_, step) => ({
    x: from.x + ((to.x - from.x) * step) / steps,
    y: from.y + ((to.y - from.y) * step) / steps,
  }));
}

test.describe("touch", () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, "Touch is checked on the phones");
  });

  test("opens a place when its marker is tapped", async ({ page }) => {
    await openModel(page);
    const marker = await markerAt(page, "medieval-bridge");
    if (marker === null) throw new Error("The bridge has no marker");
    await page.touchscreen.tap(marker.x, marker.y);
    await expect(page).toHaveURL("/lugar/puente-medieval");
  });

  test("centres on the point under a double tap", async ({ page }) => {
    await openModel(page);
    const start = await cameraState(page);
    const box = await page.locator("canvas").boundingBox();
    if (box === null) throw new Error("The canvas has no size");
    const point = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 };
    await page.evaluate(({ x, y }) => {
      const canvas = document.querySelector("canvas");
      if (canvas === null) throw new Error("No canvas");
      const touch = {
        clientX: x,
        clientY: y,
        pointerType: "touch",
        pointerId: 7,
        isPrimary: true,
        bubbles: true,
      };
      for (let tap = 0; tap < 2; tap += 1) {
        canvas.dispatchEvent(new PointerEvent("pointerdown", touch));
        canvas.dispatchEvent(new PointerEvent("pointerup", touch));
      }
    }, point);
    await expect.poll(async () => (await cameraState(page)).target).not.toEqual(start.target);
  });

  test("turns with one finger and zooms with two", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Multi touch is sent through CDP");
    await openModel(page);
    const box = await page.locator("canvas").boundingBox();
    if (box === null) throw new Error("The canvas has no size");
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const start = await cameraState(page);
    await touchPath(page, [line({ x: middle.x - 80, y: middle.y }, { x: middle.x + 80, y: middle.y })]);
    await expect
      .poll(async () => Math.abs(azimuth(await cameraState(page)) - azimuth(start)))
      .toBeGreaterThan(0.1);
    const before = cameraDistance(await cameraState(page));
    await touchPath(page, [
      line({ x: middle.x - 30, y: middle.y }, { x: middle.x - 140, y: middle.y }),
      line({ x: middle.x + 30, y: middle.y }, { x: middle.x + 140, y: middle.y }),
    ]);
    await expect.poll(async () => cameraDistance(await cameraState(page))).toBeLessThan(before * 0.9);
  });

  test("groups the markers that overlap and parts them when the group is tapped", async ({ page }) => {
    await openModel(page);
    const groups = await markerGroups(page);
    expect(groups.length).toBeGreaterThan(0);
    const [group] = groups;
    if (group === undefined) throw new Error("No group to tap");
    await page.touchscreen.tap(group.x, group.y);
    await expect
      .poll(async () => (await markerGroups(page)).some(({ ids }) => ids.join() === group.ids.join()))
      .toBe(false);
  });
});
