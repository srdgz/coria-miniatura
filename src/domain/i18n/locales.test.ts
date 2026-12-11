import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  HOME,
  LANGUAGE_TAGS,
  LOCALES,
  homePath,
  isLocale,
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
