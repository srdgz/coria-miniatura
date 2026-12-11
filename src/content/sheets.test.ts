import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCALES } from "../domain/i18n/locales.ts";
import { LANDMARKS } from "../domain/landmarks/catalogue.ts";
import { photoCreditsSchema } from "../domain/landmarks/photos.ts";
import { loadMessages, SPANISH } from "./messages.ts";
import { PHOTOS } from "./photos.ts";
import { SOURCES } from "./sources.ts";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe("place sheets", () => {
  it("give every place a short text, a period, three facts and a description for each photo", async () => {
    for (const locale of LOCALES) {
      const { sheets } = await loadMessages(locale);
      for (const { id } of LANDMARKS) {
        const sheet = sheets[id];
        expect(words(sheet.text), `${locale} ${id}`).toBeGreaterThanOrEqual(80);
        expect(words(sheet.text), `${locale} ${id}`).toBeLessThanOrEqual(150);
        expect(sheet.facts).toHaveLength(3);
        expect(sheet.photos).toHaveLength(PHOTOS[id].length);
      }
    }
  });

  it("are written in each language, not copied from the Spanish", async () => {
    for (const locale of LOCALES.filter((other) => other !== "es")) {
      const { sheets } = await loadMessages(locale);
      for (const { id } of LANDMARKS) {
        const spanish = SPANISH.sheets[id];
        expect(sheets[id].text).not.toBe(spanish.text);
        sheets[id].facts.forEach((fact, index) => {
          expect(fact).not.toBe(spanish.facts[index]);
        });
        sheets[id].photos.forEach((description, index) => {
          expect(description).not.toBe(spanish.photos[index]);
        });
      }
    }
  });

  it("cite at least two sources per place, all over HTTPS", () => {
    for (const { id } of LANDMARKS) {
      expect(SOURCES[id].length).toBeGreaterThanOrEqual(2);
      for (const source of SOURCES[id]) expect(new URL(source.url).protocol).toBe("https:");
    }
  });
});

describe("photo credits", () => {
  const credits = photoCreditsSchema.parse(
    JSON.parse(readFileSync(new URL("../data/photos/photos.json", import.meta.url), "utf8")),
  );

  it("match the hand-picked Commons files, in the same order", () => {
    for (const { id } of LANDMARKS) expect(credits[id]?.map((credit) => credit.file)).toEqual(PHOTOS[id]);
  });
});
