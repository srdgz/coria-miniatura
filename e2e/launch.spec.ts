import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openModel } from "./helpers.ts";

const SITE = "https://coria-miniatura.vercel.app";

const PAGES = [
  {
    path: "/",
    lang: "es-ES",
    title: "Coria, la ciudad amurallada, en miniatura",
    image: "/og/es/home.jpg",
  },
  {
    path: "/en/place/cathedral",
    lang: "en-GB",
    title: "Cathedral of Santa María de la Asunción · Coria in miniature",
    image: "/og/en/cathedral.jpg",
  },
  {
    path: "/pt/sobre",
    lang: "pt-PT",
    title: "Sobre a maqueta · Coria em miniatura",
    image: "/og/pt/home.jpg",
  },
] as const;

const ABOUT = [
  {
    path: "/acerca",
    title: "Acerca de la maqueta",
    back: "Volver a la ciudad",
    repository: "Ver el código en GitHub",
  },
  {
    path: "/en/about",
    title: "About the model",
    back: "Back to the town",
    repository: "See the code on GitHub",
  },
  {
    path: "/pt/sobre",
    title: "Sobre a maqueta",
    back: "Voltar à cidade",
    repository: "Ver o código no GitHub",
  },
] as const;

test.describe("shared links", () => {
  test.beforeEach(({ browserName, isMobile }) => {
    test.skip(browserName !== "chromium" || isMobile, "The served HTML is the same for every browser");
  });

  for (const { path, lang, title, image } of PAGES) {
    test(`serves ${path} with its own title, image and languages before any script runs`, async ({
      request,
    }) => {
      const response = await request.get(path);
      expect(response.ok()).toBe(true);
      const html = await response.text();
      expect(html).toContain(`<html lang="${lang}">`);
      expect(html).toContain(`<title data-prerendered>${title}</title>`);
      expect(html).toContain(`<meta property="og:title" content="${title}" />`);
      expect(html).toContain(`<meta property="og:image" content="${SITE}${image}" />`);
      expect(html).toContain(`<link rel="canonical" href="${SITE}${path === "/" ? "/" : path}" />`);
      expect(html.match(/rel="alternate" hreflang=/g)).toHaveLength(4);
      expect(html.match(/name="description"/g)).toHaveLength(1);
    });
  }

  test("offers a sitemap with every page in every language and lets crawlers in", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap.match(/<loc>/g)).toHaveLength(36);
    expect(await (await request.get("/robots.txt")).text()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  test("has a 1200 × 630 share image for the model and every place in every language", async ({ page }) => {
    await page.goto("/robots.txt");
    const sizes = await page.evaluate(async () => {
      const places = [
        "home",
        "cathedral",
        "castle",
        "walls",
        "medieval-bridge",
        "royal-jail",
        "san-pedro-square",
        "madre-de-dios-convent",
        "santiago-church",
        "conciliar-seminary",
        "episcopal-jail",
      ];
      const urls = ["es", "en", "pt"].flatMap((locale) =>
        places.map((place) => `/og/${locale}/${place}.jpg`),
      );
      return Promise.all(
        urls.map(
          (url) =>
            new Promise<string>((resolve) => {
              const image = new Image();
              image.onload = () => {
                resolve(`${String(image.naturalWidth)}x${String(image.naturalHeight)}`);
              };
              image.onerror = () => {
                resolve(`missing ${url}`);
              };
              image.src = url;
            }),
        ),
      );
    });
    expect(sizes).toEqual(Array(33).fill("1200x630"));
  });

  test("keeps the tab title in step with the screen once the app runs", async ({ page }) => {
    await openModel(page, "/lugar/castillo");
    await expect(page).toHaveTitle("Castillo de Coria · Coria en miniatura");
    expect(await page.locator("title").count()).toBe(1);
    await page
      .getByRole("link", { name: /Volver a la ciudad/ })
      .first()
      .click();
    await expect(page).toHaveTitle("Coria, la ciudad amurallada, en miniatura");
  });
});

test.describe("about page", () => {
  for (const { path, title, back, repository } of ABOUT) {
    test(`tells how the model was made and credits everything at ${path}`, async ({ page }) => {
      await openModel(page, path);
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeFocused();
      await expect(page.getByRole("link", { name: new RegExp(repository) })).toHaveAttribute(
        "href",
        "https://github.com/srdgz/coria-miniatura",
      );
      await expect(page.getByRole("link", { name: /ODbL/ })).toBeAttached();
      await expect(page.getByRole("main").getByRole("link", { name: new RegExp(back) })).toBeAttached();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test("opens from the top bar and from the short credits, and closes with Escape", async ({
    page,
    isMobile,
  }) => {
    await openModel(page);
    if (isMobile) {
      await page.getByRole("link", { name: /OpenStreetMap · IGN/ }).click();
    } else {
      await page
        .getByRole("navigation", { name: "Principal" })
        .getByRole("link", { name: "Acerca de" })
        .click();
    }
    await expect(page).toHaveURL("/acerca");
    await expect(page.getByRole("heading", { level: 2, name: "Acerca de la maqueta" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
  });
});
