import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { ui } from "../../content/es/ui.ts";
import { Header } from "./Header.tsx";

describe("Header", () => {
  it("shows the full name as the only top level heading", async () => {
    const screen = await render(<Header />);
    await expect.element(screen.getByRole("heading", { level: 1 })).toHaveTextContent(ui.appName);
  });

  it("is exposed as the page banner", async () => {
    const screen = await render(<Header />);
    await expect.element(screen.getByRole("banner")).toBeVisible();
  });
});
