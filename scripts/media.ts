import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import gifenc from "gifenc";
import { chromium, devices, type Browser, type Page } from "playwright";
import pngjs from "pngjs";
import { ui as en } from "../src/content/en/ui.ts";
import { ui as es } from "../src/content/es/ui.ts";
import { ui as pt } from "../src/content/pt/ui.ts";
import { ABOUT, HOME, LOCALES, landmarkScreen, pathFor } from "../src/domain/i18n/locales.ts";
import { LANDMARKS } from "../src/domain/landmarks/catalogue.ts";
import { SHARE_IMAGE, shareImagePath } from "../src/domain/seo/head.ts";

const PORT = 4195;
const BASE = `http://127.0.0.1:${String(PORT)}`;
const MESSAGES = { es, en, pt } as const;
const SHARE_DIR = "public";
const README_DIR = join("docs", "media");
const TURN_FRAMES = 36;

type Card = { readonly title: string; readonly subtitle: string };

async function serve(): Promise<ChildProcess> {
  const args = ["node_modules/vite/bin/vite.js", "preview", "--mode", "test", "--outDir", "dist-test"];
  const server = spawn(
    process.execPath,
    [...args, "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
    {
      stdio: "ignore",
    },
  );
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      if ((await fetch(BASE)).ok) return server;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  server.kill();
  throw new Error(`The preview server never answered on ${BASE}`);
}

async function open(page: Page, path: string): Promise<void> {
  await page.goto(`${BASE}${path}${path.includes("?") ? "&" : "?"}prueba`);
  await page.locator('body[data-scene-ready="true"]').waitFor({ state: "attached", timeout: 120_000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await settle(page);
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const tick = () => {
          frames += 1;
          if (frames >= 4) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  await page.waitForTimeout(300);
}

async function onlyTheModel(page: Page, card: Card | null): Promise<void> {
  await page.evaluate((content) => {
    const style = document.createElement("style");
    style.textContent = `
      body * { visibility: hidden !important; }
      canvas, #share-card, #share-card * { visibility: visible !important; }
      #share-card {
        position: fixed; inset: 0 auto 0 0; z-index: 10; width: 52%;
        display: flex; flex-direction: column; justify-content: center; gap: 20px;
        padding-left: 72px;
        background: linear-gradient(
          to right,
          var(--color-background) 0%,
          color-mix(in srgb, var(--color-background) 82%, transparent) 50%,
          transparent 100%
        );
      }
      #share-card h1 {
        margin: 0; font-family: var(--font-display); font-weight: 400; line-height: 1.02;
        color: var(--color-ink); letter-spacing: -0.01em;
      }
      #share-card h1 { max-width: 470px; }
      #share-card p {
        max-width: 340px; margin: 0; font-family: var(--font-display); font-style: italic; font-size: 30px;
        color: var(--color-muted);
      }
      #share-card hr { width: 64px; margin: 0; border: 0; border-top: 3px solid var(--color-accent); }
    `;
    document.head.append(style);
    if (content === null) return;
    const box = document.createElement("div");
    box.id = "share-card";
    const rule = document.createElement("hr");
    const title = document.createElement("h1");
    title.textContent = content.title;
    title.style.fontSize = content.title.length > 24 ? "58px" : "84px";
    const subtitle = document.createElement("p");
    subtitle.textContent = content.subtitle;
    box.append(rule, title, subtitle);
    document.body.append(box);
  }, card);
  await settle(page);
}

async function shareImages(browser: Browser): Promise<number> {
  const context = await browser.newContext({ viewport: SHARE_IMAGE, deviceScaleFactor: 1, locale: "es-ES" });
  const page = await context.newPage();
  let written = 0;
  for (const locale of LOCALES) {
    const ui = MESSAGES[locale];
    const shots = [
      {
        path: pathFor(locale, ABOUT),
        screen: HOME,
        card: { title: ui.brand.place, subtitle: ui.brand.subtitle },
      },
      ...LANDMARKS.map(({ id }) => ({
        path: pathFor(locale, landmarkScreen(id)),
        screen: landmarkScreen(id),
        card: { title: ui.places.names[id], subtitle: ui.shortName },
      })),
    ];
    for (const shot of shots) {
      await open(page, shot.path);
      await onlyTheModel(page, shot.card);
      const file = join(SHARE_DIR, shareImagePath(locale, shot.screen));
      mkdirSync(join(file, ".."), { recursive: true });
      await page.screenshot({ path: file, type: "jpeg", quality: 82 });
      written += 1;
    }
  }
  await context.close();
  return written;
}

async function readmeShots(browser: Browser): Promise<void> {
  mkdirSync(README_DIR, { recursive: true });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "es-ES" });
  const page = await desktop.newPage();
  await open(page, "/");
  await page.screenshot({ path: join(README_DIR, "day.jpg"), type: "jpeg", quality: 86 });
  await page.getByRole("button", { name: "Noche" }).click();
  await page.waitForFunction(() => window.__coria?.night?.() === 1);
  await settle(page);
  await page.screenshot({ path: join(README_DIR, "night.jpg"), type: "jpeg", quality: 86 });
  await open(page, pathFor("es", landmarkScreen("cathedral")));
  await page.screenshot({ path: join(README_DIR, "cathedral.jpg"), type: "jpeg", quality: 86 });
  await desktop.close();

  const { viewport, userAgent, isMobile, hasTouch } = devices["Pixel 7"];
  const phone = await browser.newContext({
    viewport,
    userAgent,
    isMobile,
    hasTouch,
    deviceScaleFactor: 2,
    locale: "es-ES",
  });
  const mobile = await phone.newPage();
  await open(mobile, "/");
  await mobile.screenshot({ path: join(README_DIR, "phone.jpg"), type: "jpeg", quality: 86 });
  await phone.close();
}

async function turningGif(browser: Browser): Promise<void> {
  const context = await browser.newContext({ viewport: { width: 640, height: 400 }, locale: "es-ES" });
  const page = await context.newPage();
  await open(page, "/");
  await onlyTheModel(page, null);
  const start = await page.evaluate(() => {
    const read = window.__coria?.camera;
    if (read === undefined) throw new Error("Test hooks are not exposed");
    return read();
  });
  const [tx, ty, tz] = start.target;
  const [px, py, pz] = start.position;
  const radius = Math.hypot(px - tx, pz - tz);
  const base = Math.atan2(pz - tz, px - tx);
  const encoder = gifenc.GIFEncoder();
  let palette: number[][] | null = null;
  for (let frame = 0; frame < TURN_FRAMES; frame += 1) {
    const angle = base + (frame / TURN_FRAMES) * Math.PI * 2;
    const position = [tx + Math.cos(angle) * radius, py, tz + Math.sin(angle) * radius] as const;
    await page.evaluate(
      async ([eye, target]) => {
        await window.__coria?.lookAt?.([...eye], [...target]);
      },
      [position, [tx, ty, tz]] as const,
    );
    await settle(page);
    const { data, width, height } = pngjs.PNG.sync.read(await page.screenshot({ type: "png" }));
    const rgba = new Uint8Array(data);
    palette ??= gifenc.quantize(rgba, 256);
    encoder.writeFrame(
      gifenc.applyPalette(rgba, palette),
      width,
      height,
      frame === 0 ? { palette, delay: 90 } : { delay: 90 },
    );
  }
  encoder.finish();
  writeFileSync(join(README_DIR, "turn.gif"), encoder.bytes());
  await context.close();
}

const server = await serve();
const browser = await chromium.launch();
try {
  const only = process.argv[2];
  if (only === undefined || only === "share")
    console.log(`${String(await shareImages(browser))} share images`);
  if (only === undefined || only === "readme") {
    await readmeShots(browser);
    await turningGif(browser);
    console.log("README captures and GIF");
  }
} finally {
  await browser.close();
  server.kill();
}
