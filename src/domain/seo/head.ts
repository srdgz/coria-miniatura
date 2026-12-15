import {
  DEFAULT_LOCALE,
  LANGUAGE_TAGS,
  LOCALES,
  pathFor,
  type Locale,
  type Screen,
} from "../i18n/locales.ts";

export const SITE_URL = "https://coria-miniatura.vercel.app";

export const SHARE_IMAGE = { width: 1200, height: 630 } as const;

export type HeadTexts = {
  readonly siteName: string;
  readonly title: string;
  readonly description: string;
  readonly imageAlt: string;
};

export type Alternate = { readonly hreflang: string; readonly href: string };

export type Head = {
  readonly lang: string;
  readonly title: string;
  readonly description: string;
  readonly siteName: string;
  readonly canonical: string;
  readonly alternates: readonly Alternate[];
  readonly ogLocale: string;
  readonly ogAlternateLocales: readonly string[];
  readonly image: {
    readonly url: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
};

export function absoluteUrl(path: string, site: string = SITE_URL): string {
  return `${site}${path}`;
}

export function shareImagePath(locale: Locale, screen: Screen): string {
  return `/og/${locale}/${screen.kind === "landmark" ? screen.id : "home"}.jpg`;
}

const ogLocaleOf = (locale: Locale) => LANGUAGE_TAGS[locale].replace("-", "_");

export function headFor(locale: Locale, screen: Screen, texts: HeadTexts, site: string = SITE_URL): Head {
  const urlIn = (target: Locale) => absoluteUrl(pathFor(target, screen), site);
  return {
    lang: LANGUAGE_TAGS[locale],
    title: texts.title,
    description: texts.description,
    siteName: texts.siteName,
    canonical: urlIn(locale),
    alternates: [
      ...LOCALES.map((target) => ({ hreflang: LANGUAGE_TAGS[target], href: urlIn(target) })),
      { hreflang: "x-default", href: urlIn(DEFAULT_LOCALE) },
    ],
    ogLocale: ogLocaleOf(locale),
    ogAlternateLocales: LOCALES.filter((target) => target !== locale).map(ogLocaleOf),
    image: {
      url: absoluteUrl(shareImagePath(locale, screen), site),
      alt: texts.imageAlt,
      ...SHARE_IMAGE,
    },
  };
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const meta = (key: "name" | "property", name: string, content: string) =>
  `<meta ${key}="${name}" content="${escapeHtml(content)}" />`;

export function renderHead(head: Head): string {
  return [
    `<title data-prerendered>${escapeHtml(head.title)}</title>`,
    meta("name", "description", head.description),
    `<link rel="canonical" href="${escapeHtml(head.canonical)}" />`,
    ...head.alternates.map(
      ({ hreflang, href }) => `<link rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}" />`,
    ),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", head.siteName),
    meta("property", "og:title", head.title),
    meta("property", "og:description", head.description),
    meta("property", "og:url", head.canonical),
    meta("property", "og:locale", head.ogLocale),
    ...head.ogAlternateLocales.map((locale) => meta("property", "og:locale:alternate", locale)),
    meta("property", "og:image", head.image.url),
    meta("property", "og:image:type", "image/jpeg"),
    meta("property", "og:image:width", String(head.image.width)),
    meta("property", "og:image:height", String(head.image.height)),
    meta("property", "og:image:alt", head.image.alt),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", head.title),
    meta("name", "twitter:description", head.description),
    meta("name", "twitter:image", head.image.url),
    meta("name", "twitter:image:alt", head.image.alt),
  ].join("\n    ");
}

const STATIC_DESCRIPTION = /\s*<meta\s+name="description"[^>]*>/;
const HTML_LANG = /<html lang="[^"]*">/;

export function applyHead(html: string, head: Head): string {
  if (!html.includes("</head>") || !HTML_LANG.test(html)) throw new Error("The page has no head to fill");
  return html
    .replace(HTML_LANG, `<html lang="${head.lang}">`)
    .replace(STATIC_DESCRIPTION, "")
    .replace("</head>", `  ${renderHead(head)}\n  </head>`);
}

export function sitemap(screens: readonly Screen[], site: string = SITE_URL): string {
  const entries = screens.flatMap((screen) =>
    LOCALES.map((locale) => {
      const links = headFor(locale, screen, { siteName: "", title: "", description: "", imageAlt: "" }, site)
        .alternates.map(
          ({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`,
        )
        .join("\n");
      return `  <url>\n    <loc>${absoluteUrl(pathFor(locale, screen), site)}</loc>\n${links}\n  </url>`;
    }),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

export function robots(site: string = SITE_URL): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`;
}
