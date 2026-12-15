import { describe, expect, it } from "vitest";
import {
  ABOUT,
  DEFAULT_LOCALE,
  HOME,
  LANDMARK_SLUGS,
  LANGUAGE_TAGS,
  LOCALES,
  SCREENS,
  homePath,
  isLocale,
  landmarkScreen,
  localeOfTag,
  parsePath,
  pathFor,
  suggestLocale,
  translatePath,
} from "./locales.ts";

describe("locales", () => {
  it("offers Spanish first, then English and Portuguese from Portugal and Britain", () => {
    expect(LOCALES).toEqual(["es", "en", "pt"]);
    expect(DEFAULT_LOCALE).toBe("es");
    expect(LANGUAGE_TAGS).toEqual({ es: "es-ES", en: "en-GB", pt: "pt-PT" });
    expect([isLocale("pt"), isLocale("fr")]).toEqual([true, false]);
  });
});

describe("paths", () => {
  it("leaves Spanish without a prefix and gives English and Portuguese their own", () => {
    expect(LOCALES.map(homePath)).toEqual(["/", "/en", "/pt"]);
    expect(pathFor("pt", HOME)).toBe("/pt");
  });

  it("reads the language and the screen from a path", () => {
    expect(parsePath("/")).toEqual({ locale: "es", screen: HOME });
    expect(parsePath("/en/")).toEqual({ locale: "en", screen: HOME });
    expect(parsePath("/pt/rua-perdida")).toEqual({ locale: "pt", screen: null });
    expect(parsePath("/es")).toEqual({ locale: "es", screen: null });
  });

  it("takes any path to the same screen in another language, and back", () => {
    for (const from of LOCALES) {
      for (const to of LOCALES) {
        expect(translatePath(translatePath(homePath(from), to), from)).toBe(homePath(from));
      }
    }
    expect(translatePath("/calle-perdida", "en")).toBe("/en");
  });

  it("gives every place its own slug in each language and reads it back", () => {
    expect(pathFor("es", landmarkScreen("cathedral"))).toBe("/lugar/catedral");
    expect(pathFor("en", landmarkScreen("cathedral"))).toBe("/en/place/cathedral");
    expect(pathFor("pt", landmarkScreen("cathedral"))).toBe("/pt/local/catedral");
    for (const locale of LOCALES) {
      const slugs = Object.values(LANDMARK_SLUGS).map((slugs) => slugs[locale]);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const id of Object.keys(LANDMARK_SLUGS) as (keyof typeof LANDMARK_SLUGS)[]) {
        expect(parsePath(pathFor(locale, landmarkScreen(id)))).toEqual({
          locale,
          screen: landmarkScreen(id),
        });
      }
    }
    expect(translatePath("/lugar/puente-medieval", "pt")).toBe("/pt/local/ponte-medieval");
  });

  it("gives the about page its own word in each language and reads it back", () => {
    expect(LOCALES.map((locale) => pathFor(locale, ABOUT))).toEqual(["/acerca", "/en/about", "/pt/sobre"]);
    for (const locale of LOCALES)
      expect(parsePath(pathFor(locale, ABOUT))).toEqual({ locale, screen: ABOUT });
    expect(translatePath("/acerca", "pt")).toBe("/pt/sobre");
    expect(parsePath("/en/acerca").screen).toBeNull();
  });

  it("lists every screen once: the model, the about page and the eight places", () => {
    expect(SCREENS).toHaveLength(10);
    expect(new Set(SCREENS.map((screen) => pathFor("en", screen))).size).toBe(10);
  });

  it("refuses unknown places and paths of the wrong shape", () => {
    expect(parsePath("/lugar/alcazar").screen).toBeNull();
    expect(parsePath("/en/lugar/catedral").screen).toBeNull();
    expect(parsePath("/lugar/catedral/fotos").screen).toBeNull();
  });
});

describe("suggestLocale", () => {
  it("proposes the browser language when it is one of ours and not the current one", () => {
    expect(localeOfTag("pt-BR")).toBe("pt");
    expect(localeOfTag("fr-FR")).toBeNull();
    expect(suggestLocale({ current: "es", stored: null, preferred: ["fr-FR", "en-GB", "pt"] })).toBe("en");
    expect(suggestLocale({ current: "es", stored: null, preferred: ["es-ES", "en"] })).toBeNull();
    expect(suggestLocale({ current: "es", stored: null, preferred: ["fr"] })).toBeNull();
    expect(suggestLocale({ current: "es", stored: null, preferred: [""] })).toBeNull();
  });

  it("prefers a language chosen before, and stays quiet once Spanish was chosen", () => {
    expect(suggestLocale({ current: "es", stored: "pt", preferred: ["en"] })).toBe("pt");
    expect(suggestLocale({ current: "es", stored: "es", preferred: ["en"] })).toBeNull();
    expect(suggestLocale({ current: "es", stored: "xx", preferred: ["en"] })).toBe("en");
  });
});
