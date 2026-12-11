import { describe, expect, it } from "vitest";
import { LOCALES } from "../domain/i18n/locales.ts";
import { LANGUAGE_NAMES, SPANISH, loadMessages } from "./messages.ts";

function leaves(value: unknown, path = ""): [string, unknown][] {
  if (typeof value !== "object" || value === null) return [[path, value]];
  return Object.entries(value).flatMap(([key, inner]) => leaves(inner, `${path}.${key}`));
}

describe("loadMessages", () => {
  it("loads every language once, with the same texts as the Spanish and none left empty", async () => {
    const shape = leaves(SPANISH).map(([path]) => path);
    for (const locale of LOCALES) {
      const messages = await loadMessages(locale);
      expect(loadMessages(locale)).toBe(loadMessages(locale));
      expect(leaves(messages).map(([path]) => path)).toEqual(shape);
      for (const [, text] of leaves(messages))
        expect(typeof text === "string" && text.trim() !== "").toBe(true);
    }
    expect((await loadMessages("en")).appName).toBe("Coria, the walled town, in miniature");
    expect((await loadMessages("pt")).appName).toBe("Coria, a cidade amuralhada, em miniatura");
  });

  it("names each language in itself", () => {
    expect(LANGUAGE_NAMES).toEqual({ es: "Español", en: "English", pt: "Português" });
  });
});
