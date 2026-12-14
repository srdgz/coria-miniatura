import { expect, type Page } from "@playwright/test";
import type { LatLon } from "../src/domain/geo/projection.ts";
import { projection } from "../src/domain/model/area.ts";

const SCENE_TIMEOUT_MS = 90_000;

export async function openModel(page: Page, path = "/"): Promise<void> {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  const separator = path.includes("?") ? "&" : "?";
  await page.goto(`${path}${separator}prueba`);

  const ready = page.locator('body[data-scene-ready="true"]');
  const fallback = page.getByRole("alert");
  const reasons = () => (problems.length > 0 ? problems.join("\n") : "no console output");

  try {
    await expect(ready.or(fallback).first()).toBeAttached({ timeout: SCENE_TIMEOUT_MS });
  } catch {
    throw new Error(`The scene never became ready:\n${reasons()}`);
  }

  if (await fallback.isVisible()) {
    throw new Error(`The scene fell back to the no WebGL message:\n${reasons()}`);
  }

  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

export async function transitionsSettled(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((animation) => !(animation instanceof CSSTransition) || animation.playState === "finished"),
  );
}

export async function renderStats(page: Page) {
  return page.evaluate(() => {
    const stats = window.__coria?.renderStats;
    if (!stats) throw new Error("Test hooks are not exposed");
    return stats();
  });
}

export async function groundAt(page: Page, position: LatLon): Promise<number> {
  const { x, z } = projection.toLocal(position);
  return page.evaluate(
    ([localX, localZ]) => {
      const ground = window.__coria?.groundAt;
      if (!ground) throw new Error("Test hooks are not exposed");
      return ground(localX, localZ);
    },
    [x, z] as const,
  );
}

export async function lookAt(page: Page, position: LatLon, distance: number, height: number): Promise<void> {
  const { x, z } = projection.toLocal(position);
  await page.evaluate(
    async ([localX, localZ, away, up]) => {
      const hooks = window.__coria;
      if (!hooks?.lookAt || !hooks.groundAt) throw new Error("Test hooks are not exposed");
      const ground = hooks.groundAt(localX, localZ);
      await hooks.lookAt([localX + away * 0.6, ground + up, localZ + away * 0.8], [localX, ground, localZ]);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    },
    [x, z, distance, height] as const,
  );
}

export async function cameraState(page: Page) {
  return page.evaluate(() => {
    const read = window.__coria?.camera;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });
}

export async function landmarkStates(page: Page) {
  return page.evaluate(() => {
    const read = window.__coria?.landmarks;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });
}

export async function sketchedCity(page: Page) {
  return page.evaluate(() => {
    const read = window.__coria?.sketchedCity;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });
}

export async function markerAt(page: Page, id: string) {
  return page.evaluate((landmark) => {
    const read = window.__coria?.markerAt;
    if (!read) throw new Error("Test hooks are not exposed");
    return read(landmark);
  }, id);
}

async function unfoldMenu(page: Page, label: string): Promise<void> {
  const toggle = page.getByRole("button", { name: label, exact: true });
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.click();
}

export async function openPlacesMenu(page: Page, menu = "Menú", nav = "Principal", places = "Lugares") {
  await unfoldMenu(page, menu);
  const button = page.getByRole("navigation", { name: nav }).getByRole("button", { name: places });
  if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
}

export async function chooseLanguage(page: Page, nav: string, language: string): Promise<void> {
  const languages = page.getByRole("navigation", { name: nav });
  await languages.getByRole("button").click();
  await languages.getByRole("link", { name: language }).click();
}

export async function nightLevel(page: Page): Promise<number> {
  return page.evaluate(() => {
    const read = window.__coria?.night;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });
}

export async function markerGroups(page: Page) {
  return page.evaluate(() => {
    const read = window.__coria?.markerGroups;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });
}

export function cameraDistance({ position, target }: { position: number[]; target: number[] }): number {
  return Math.hypot(...position.map((value, index) => value - (target[index] ?? 0)));
}

export function azimuth({ position, target }: { position: number[]; target: number[] }): number {
  return Math.atan2((position[0] ?? 0) - (target[0] ?? 0), (position[2] ?? 0) - (target[2] ?? 0));
}

export async function loseContext(page: Page, restoreAfterMs: number | null): Promise<void> {
  await page.evaluate(async (delay) => {
    const canvas = document.querySelector("canvas");
    const context = canvas?.getContext("webgl2") ?? null;
    const extension = context?.getExtension("WEBGL_lose_context") ?? null;
    if (extension === null) throw new Error("WEBGL_lose_context is not available");
    extension.loseContext();
    if (delay === null) return;
    await new Promise((resolve) => setTimeout(resolve, delay));
    extension.restoreContext();
  }, restoreAfterMs);
}
