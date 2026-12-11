import { describe, expect, it } from "vitest";
import { SPANISH } from "../../content/messages.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { Header } from "./Header.tsx";

describe("Header", () => {
  it("shows the full name as the only top level heading", async () => {
    const screen = await inLocale("es", "/", <Header />);
    await expect.element(screen.getByRole("heading", { level: 1 })).toHaveTextContent(SPANISH.appName);
    await expect.element(screen.getByRole("banner")).toBeVisible();
  });

  it("offers the three languages, each named in itself and pointing at the same screen", async () => {
    const screen = await inLocale("en", "/en", <Header />);
    await expect
      .element(screen.getByRole("heading", { level: 1 }))
      .toHaveTextContent("Coria, the walled town, in miniature");
    const nav = screen.getByRole("navigation", { name: "Language" });
    await expect.element(nav.getByRole("link", { name: "Español" })).toHaveAttribute("href", "/");
    await expect.element(nav.getByRole("link", { name: "Português" })).toHaveAttribute("href", "/pt");
    await expect.element(nav.getByRole("link", { name: "Português" })).toHaveAttribute("lang", "pt-PT");
    await expect.element(nav.getByRole("link", { name: "English" })).toHaveAttribute("aria-current", "page");
  });

  it("remembers the language chosen", async () => {
    localStorage.removeItem("coria.locale");
    const screen = await inLocale("es", "/", <Header />);
    await screen.getByRole("link", { name: "Português" }).click();
    expect(localStorage.getItem("coria.locale")).toBe("pt");
  });
});
