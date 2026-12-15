import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ui as en } from "../src/content/en/ui.ts";
import { ui as es } from "../src/content/es/ui.ts";
import { ui as pt } from "../src/content/pt/ui.ts";
import { LOCALES, SCREENS, pathFor, type Locale, type Screen } from "../src/domain/i18n/locales.ts";
import { splitLead } from "../src/domain/landmarks/lead.ts";
import { applyHead, headFor, robots, sitemap, type HeadTexts } from "../src/domain/seo/head.ts";

const MESSAGES = { es, en, pt } as const;

export function headTexts(locale: Locale, screen: Screen): HeadTexts {
  const ui = MESSAGES[locale];
  const common = { siteName: ui.shortName, imageAlt: ui.share.image };
  if (screen.kind === "home") return { ...common, title: ui.appName, description: ui.description };
  if (screen.kind === "about")
    return { ...common, title: `${ui.about.title} · ${ui.shortName}`, description: ui.about.intro };
  const name = ui.places.names[screen.id];
  return {
    ...common,
    title: `${name} · ${ui.shortName}`,
    description: splitLead(ui.sheets[screen.id].text).lead,
    imageAlt: ui.share.place.replace("{place}", name),
  };
}

export function pageFile(path: string): string {
  return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}

function prerender(outDir: string): void {
  const shell = readFileSync(join(outDir, "index.html"), "utf8");
  let pages = 0;
  for (const screen of SCREENS) {
    for (const locale of LOCALES) {
      const file = join(outDir, pageFile(pathFor(locale, screen)));
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, applyHead(shell, headFor(locale, screen, headTexts(locale, screen))));
      pages += 1;
    }
  }
  writeFileSync(join(outDir, "sitemap.xml"), sitemap(SCREENS));
  writeFileSync(join(outDir, "robots.txt"), robots());
  console.log(`Prerendered ${String(pages)} pages, sitemap.xml and robots.txt into ${outDir}`);
}

if (import.meta.main) prerender(process.argv[2] ?? "dist");
