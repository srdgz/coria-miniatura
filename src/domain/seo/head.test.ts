import { describe, expect, it } from "vitest";
import { ABOUT, HOME, LOCALES, SCREENS, landmarkScreen } from "../i18n/locales.ts";
import {
  SITE_URL,
  absoluteUrl,
  applyHead,
  escapeHtml,
  headFor,
  renderHead,
  robots,
  shareImagePath,
  sitemap,
} from "./head.ts";

const texts = {
  siteName: "Coria en miniatura",
  title: "Catedral · Coria en miniatura",
  description: "La catedral se asoma a la vega.",
  imageAlt: "La Catedral en la maqueta",
};

const SHELL = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="description"
      content="Texto de siempre."
    />
  </head>
  <body></body>
</html>`;

describe("headFor", () => {
  it("points the canonical address and the share image at the page in its own language", () => {
    const head = headFor("en", landmarkScreen("cathedral"), texts);
    expect(head.lang).toBe("en-GB");
    expect(head.canonical).toBe(`${SITE_URL}/en/place/cathedral`);
    expect(head.image).toEqual({
      url: `${SITE_URL}/og/en/cathedral.jpg`,
      alt: texts.imageAlt,
      width: 1200,
      height: 630,
    });
    expect(head.ogLocale).toBe("en_GB");
    expect(head.ogAlternateLocales).toEqual(["es_ES", "pt_PT"]);
  });

  it("links every language to the others and to Spanish as the default", () => {
    for (const screen of SCREENS) {
      const heads = LOCALES.map((locale) => headFor(locale, screen, texts));
      const sets = heads.map((head) => JSON.stringify(head.alternates));
      expect(new Set(sets).size).toBe(1);
      for (const head of heads) expect(head.alternates.map(({ href }) => href)).toContain(head.canonical);
    }
    expect(headFor("pt", HOME, texts).alternates).toEqual([
      { hreflang: "es-ES", href: `${SITE_URL}/` },
      { hreflang: "en-GB", href: `${SITE_URL}/en` },
      { hreflang: "pt-PT", href: `${SITE_URL}/pt` },
      { hreflang: "x-default", href: `${SITE_URL}/` },
    ]);
  });

  it("shares the image of the model on the home and about pages", () => {
    expect(shareImagePath("pt", ABOUT)).toBe("/og/pt/home.jpg");
    expect(shareImagePath("es", HOME)).toBe("/og/es/home.jpg");
    expect(absoluteUrl("/acerca", "https://example.org")).toBe("https://example.org/acerca");
  });
});

describe("renderHead and applyHead", () => {
  it("escapes the texts it writes into the page", () => {
    expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
    );
    const html = renderHead(headFor("es", HOME, { ...texts, title: `Coria "en" <miniatura>` }));
    expect(html).toContain("<title data-prerendered>Coria &quot;en&quot; &lt;miniatura&gt;</title>");
  });

  it("sets the language, replaces the static description and adds the share tags", () => {
    const page = applyHead(SHELL, headFor("pt", ABOUT, texts));
    expect(page).toContain('<html lang="pt-PT">');
    expect(page).not.toContain("Texto de siempre.");
    expect(page.match(/name="description"/g)).toHaveLength(1);
    expect(page).toContain(`<link rel="canonical" href="${SITE_URL}/pt/sobre" />`);
    expect(page).toContain(
      '<meta property="og:image" content="https://coria-miniatura.vercel.app/og/pt/home.jpg" />',
    );
    expect(page).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(page.indexOf("og:title")).toBeLessThan(page.indexOf("</head>"));
  });

  it("refuses a page without a head or a language", () => {
    expect(() => applyHead("<html><body></body></html>", headFor("es", HOME, texts))).toThrow(/no head/);
  });
});

describe("sitemap and robots", () => {
  it("lists every page in every language with its alternatives", () => {
    const xml = sitemap(SCREENS);
    expect(xml.match(/<url>/g)).toHaveLength(30);
    expect(xml).toContain(`<loc>${SITE_URL}/en/about</loc>`);
    expect(xml).toContain(`hreflang="pt-PT" href="${SITE_URL}/pt/local/ponte-medieval"`);
  });

  it("lets every crawler in and points it at the sitemap", () => {
    expect(robots("https://example.org")).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n",
    );
  });
});
