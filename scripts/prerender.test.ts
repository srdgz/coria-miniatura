import { describe, expect, it } from "vitest";
import { ABOUT, HOME, LOCALES, SCREENS, landmarkScreen, pathFor } from "../src/domain/i18n/locales.ts";
import { headTexts, pageFile } from "./prerender.ts";

describe("headTexts", () => {
  it("names the model, the about page and each place in its own language", () => {
    expect(headTexts("es", HOME).title).toBe("Coria, la ciudad amurallada, en miniatura");
    expect(headTexts("en", ABOUT).title).toBe("About the model · Coria in miniature");
    expect(headTexts("pt", landmarkScreen("medieval-bridge"))).toMatchObject({
      title: "Ponte Medieval · Coria em miniatura",
      imageAlt: "Ponte Medieval na maqueta de Coria",
    });
  });

  it("describes each place with the first sentence of its card, short enough to share", () => {
    expect(headTexts("es", landmarkScreen("cathedral")).description).toBe(
      "La catedral se asoma desde lo alto de la ciudad a la vega del Alagón.",
    );
    for (const locale of LOCALES)
      for (const screen of SCREENS) {
        const { description } = headTexts(locale, screen);
        expect(description.length).toBeGreaterThan(20);
        expect(description.length).toBeLessThanOrEqual(200);
      }
  });
});

describe("pageFile", () => {
  it("writes the Spanish home as the main page and every other path as its own HTML file", () => {
    expect(pageFile("/")).toBe("index.html");
    expect(pageFile(pathFor("en", landmarkScreen("cathedral")))).toBe("en/place/cathedral.html");
    expect(pageFile("/en")).toBe("en.html");
  });
});
