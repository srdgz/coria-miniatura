import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  cameraState,
  chooseLanguage,
  landmarkStates,
  markerAt,
  openModel,
  openPlacesMenu,
  sketchedCity,
} from "./helpers.ts";

const CATHEDRAL: readonly [number, number] = [-48, 108];

const span = (camera: { position: number[]; target: number[] }) =>
  Math.hypot(...camera.position.map((value, index) => value - (camera.target[index] ?? 0)));

test.describe("places", () => {
  test("lists the ten places in the places menu, each linking to its page", async ({ page }) => {
    await openModel(page);
    await openPlacesMenu(page);
    const links = page
      .getByRole("navigation", { name: "Principal" })
      .getByRole("list")
      .nth(1)
      .getByRole("link");
    await expect(links).toHaveCount(10);
    await expect(links.first()).toHaveAttribute("href", "/lugar/catedral");
    expect((await landmarkStates(page)).map(({ markerOpacity }) => markerOpacity)).toEqual(Array(10).fill(1));
  });

  test("dims the other categories on the model when the legend picks one", async ({ page }) => {
    await openModel(page);
    const panel = page.getByRole("region", { name: "Leyenda de la ciudad" });
    await panel.getByRole("button", { name: "Defensivo" }).click();
    await expect(panel.getByRole("status")).toHaveText("Se ven los lugares de la categoría Defensivo: 2.");
    await expect
      .poll(async () => (await landmarkStates(page)).filter(({ dimmed }) => !dimmed).map(({ id }) => id))
      .toEqual(["castle", "walls"]);
    const states = await landmarkStates(page);
    expect(states.find(({ id }) => id === "cathedral")?.markerOpacity).toBeLessThan(1);
  });

  test("opens the cathedral from the menu: its page, its framing and the city sketched around it", async ({
    page,
  }) => {
    await openModel(page);
    const overview = await cameraState(page);
    await openPlacesMenu(page);
    await page.getByRole("link", { name: /Catedral de Santa María/ }).click();
    await expect(page).toHaveURL("/lugar/catedral");
    await expect(page).toHaveTitle("Catedral de Santa María de la Asunción · Coria en miniatura");
    await expect(
      page.getByRole("heading", { level: 2, name: "Catedral de Santa María de la Asunción" }),
    ).toBeFocused();
    await expect(page.getByText("01 / 10")).toBeVisible();
    const camera = await cameraState(page);
    expect(Math.hypot(camera.target[0] - CATHEDRAL[0], camera.target[2] - CATHEDRAL[1])).toBeLessThan(40);
    expect(span(camera)).toBeLessThan(span(overview) / 2);
    expect(await sketchedCity(page)).toBe(true);
    const cathedral = (await landmarkStates(page)).find(({ id }) => id === "cathedral");
    expect(cathedral).toMatchObject({ dimmed: false, pointed: true });

    await page.getByRole("button", { name: "Explorar de cerca" }).click();
    await expect.poll(async () => span(await cameraState(page))).toBeLessThan(span(camera));
  });

  test("keeps the place and the camera when the language changes", async ({ page }) => {
    await openModel(page, "/lugar/catedral");
    const camera = await cameraState(page);
    await chooseLanguage(page, "Idioma", "English");
    await expect(page).toHaveURL("/en/place/cathedral");
    await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      "Cathedral of Santa María de la Asunción",
    );
    await chooseLanguage(page, "Language", "Português");
    await expect(page).toHaveURL("/pt/local/catedral");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
    expect(await cameraState(page)).toEqual(camera);
  });

  test("walks to the next place and back with the browser", async ({ page }) => {
    await openModel(page, "/lugar/puente-medieval");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Puente Medieval");
    await page.getByRole("link", { name: /Siguiente/ }).click();
    await expect(page).toHaveURL("/lugar/carcel-real");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Museo de la Cárcel Real");
    await page.goBack();
    await expect(page).toHaveURL("/lugar/puente-medieval?prueba");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Puente Medieval");
  });

  test("opens a place by clicking its marker on the model", async ({ page }) => {
    await openModel(page);
    const marker = await markerAt(page, "medieval-bridge");
    if (marker === null) throw new Error("The bridge has no marker");
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, marker)).toBe(
      "CANVAS",
    );
    await page.mouse.click(marker.x, marker.y);
    await expect(page).toHaveURL("/lugar/puente-medieval");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Puente Medieval");
  });

  test("goes back to the whole model with Escape", async ({ page }) => {
    await openModel(page, "/lugar/castillo");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("region", { name: "Leyenda de la ciudad" })).toBeAttached();
    await expect.poll(() => sketchedCity(page)).toBe(false);
  });

  test("lists the distances to the other nine places and links them", async ({ page }) => {
    await openModel(page, "/lugar/castillo");
    const location = page.getByRole("region", { name: "Ubicación" });
    await expect(location.getByRole("listitem")).toHaveCount(9);
    const more = page.getByRole("region", { name: "Explora más" });
    await more
      .getByRole("link", { name: /Puente Medieval/ })
      .first()
      .click();
    await expect(page).toHaveURL("/lugar/puente-medieval");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Puente Medieval");
  });

  test("scrolls to the story from the visible hint, which then steps aside", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openModel(page, "/lugar/catedral");
    const hint = page.getByRole("button", { name: "Desliza para explorar" });
    await expect(hint).toBeVisible();
    await hint.click();
    await expect(page.getByRole("region", { name: "Historia" })).toBeInViewport();
    await expect(hint).toBeHidden();
  });

  test("keeps the place in view beside every chapter, and turns the camera round it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "On a phone the chapters scroll over the lower half of the screen");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openModel(page, "/lugar/catedral");
    const first = await cameraState(page);
    for (const chapter of ["Fotografías", "Ubicación", "Fuentes"]) {
      await page.getByRole("region", { name: chapter }).scrollIntoViewIfNeeded();
      await expect.poll(async () => (await cameraState(page)).position).not.toEqual(first.position);
      const marker = await markerAt(page, "cathedral");
      if (marker === null) throw new Error(`The Catedral has no marker beside ${chapter}`);
      const covered = await page.evaluate(({ x, y }) => {
        const hit = document.elementFromPoint(x, y);
        return hit !== null && hit.tagName !== "CANVAS" && hit.closest("section") !== hit;
      }, marker);
      expect(covered, chapter).toBe(false);
    }
  });

  test("shows the not found page for a place that does not exist", async ({ page }) => {
    await page.goto("/lugar/torre-de-babel");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta calle no aparece en el plano");
  });

  test("loads the photos of the place, each with its credit, and cites the sources", async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openModel(page, "/pt/local/convento-madre-de-dios");
    const card = page.getByRole("article", { name: "Convento da Madre de Dios" });
    const photos = card.getByRole("img");
    await expect(photos).toHaveCount(2);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth), { timeout: 60_000 })
        .toBeGreaterThan(0);
    }
    await expect(card.getByText(/Foto: Zarateman/)).toHaveCount(2);
    await expect(card.getByRole("heading", { name: "Fontes" })).toBeVisible();
    await expect(card.getByRole("region", { name: "Fontes" }).getByRole("listitem")).toHaveCount(3);
  });

  test("has no accessibility violations with a place open", async ({ page }) => {
    await openModel(page, "/en/place/royal-jail");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
