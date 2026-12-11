import { expect, test } from "@playwright/test";
import { openModel } from "./helpers.ts";

const landmarks = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const read = window.__coria?.landmarks;
    if (!read) throw new Error("Test hooks are not exposed");
    return read();
  });

test.describe("places", () => {
  test("lists the eight places, each linking to its page", async ({ page }) => {
    await openModel(page);
    const panel = page.getByRole("complementary", { name: "Lugares y leyenda" });
    const summary = panel.getByText("Lugares y leyenda");
    if (!(await panel.getByRole("heading", { name: "Lugares", exact: true }).isVisible()))
      await summary.click();
    const links = panel.getByRole("list").last().getByRole("link");
    await expect(links).toHaveCount(8);
    await expect(links.first()).toHaveAttribute("href", "/lugar/catedral");
    expect((await landmarks(page)).map(({ markerOpacity }) => markerOpacity)).toEqual(Array(8).fill(1));
  });

  test("dims the other categories on the model when the legend picks one", async ({ page }) => {
    await openModel(page);
    const panel = page.getByRole("complementary", { name: "Lugares y leyenda" });
    const legend = panel.getByRole("button", { name: "Defensivo" });
    if (!(await legend.isVisible())) await panel.getByText("Lugares y leyenda").click();
    await legend.click();
    await expect(panel.getByRole("status")).toHaveText("Se ven los lugares de la categoría Defensivo: 2.");
    await expect
      .poll(async () => (await landmarks(page)).filter(({ dimmed }) => !dimmed).map(({ id }) => id))
      .toEqual(["castle", "walls"]);
    const states = await landmarks(page);
    expect(states.find(({ id }) => id === "cathedral")?.markerOpacity).toBeLessThan(1);
  });
});
