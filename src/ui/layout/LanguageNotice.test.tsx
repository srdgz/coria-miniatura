import { afterEach, describe, expect, it, vi } from "vitest";
import { inLocale } from "../i18n/inLocale.tsx";
import { LanguageNotice } from "./LanguageNotice.tsx";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem("coria.locale");
});

function prefer(...languages: string[]) {
  vi.spyOn(Navigator.prototype, "languages", "get").mockReturnValue(languages);
}

describe("LanguageNotice", () => {
  it("proposes the browser language in that language, without leaving the page", async () => {
    prefer("pt-PT", "en");
    const screen = await inLocale("es", "/", <LanguageNotice />);
    const text = screen.getByText("Esta maqueta também está disponível em português.");
    await expect.element(text).toBeVisible();
    expect(text.element().closest("aside")?.getAttribute("lang")).toBe("pt-PT");
    await expect
      .element(screen.getByRole("link", { name: "Ver em português" }))
      .toHaveAttribute("href", "/pt");
  });

  it("goes away for good once dismissed", async () => {
    prefer("en-GB");
    const screen = await inLocale("es", "/", <LanguageNotice />);
    await screen.getByRole("button", { name: "Close" }).click();
    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
    expect(localStorage.getItem("coria.locale")).toBe("es");
  });

  it("remembers the language accepted", async () => {
    prefer("en-GB");
    const screen = await inLocale("es", "/", <LanguageNotice />);
    await screen.getByRole("link", { name: "View in English" }).click();
    expect(localStorage.getItem("coria.locale")).toBe("en");
  });

  it("says nothing to a visitor whose browser is in Spanish", async () => {
    prefer("es-ES", "en");
    const screen = await inLocale("es", "/", <LanguageNotice />);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
  });
});
