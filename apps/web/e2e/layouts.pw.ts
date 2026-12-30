import { test, expect } from "@playwright/test";
import { templates, artDirection } from "@arunraj.today/templora-templates";
import { readFile } from "node:fs/promises";
test("browse distinct layout treatments and open a two-column email", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1040 });
  await page.goto("/");
  await page.getByText("Browse all").click();
  await expect(page.locator(".paper")).toHaveCount(18);
  await page.screenshot({ path: "../../artifacts/design-library.png" });
  await page.getByLabel("Design layout").selectOption("split");
  await expect(page.getByText("1–18 of 18 templates")).toBeVisible();
  await page.getByRole("button", { name: "Edit Meeting invitation" }).click();
  await expect(page.locator(".email .columns .col").first()).toBeVisible();
  await page
    .locator(".email")
    .getByText("Design review", { exact: true })
    .click();
  await page.getByLabel("Theme colors").selectOption("highlight");
  await expect(
    page.locator(".email").getByText("Design review", { exact: true }),
  ).toHaveCSS("background-color", "rgb(255, 203, 175)");
  await page.locator(".props select").first().selectOption("midnight");
  await expect(
    page.locator(".email").getByText("Design review", { exact: true }),
  ).toHaveCSS("background-color", "rgb(189, 250, 226)");
  await page.getByTitle("Mobile", { exact: true }).click();
  await expect(page.frameLocator("iframe").locator("h1")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.frameLocator("iframe").locator("h1")).toHaveCSS(
    "background-color",
    "rgb(189, 250, 226)",
  );
});
test("exported email layouts fit a 320px viewport", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 320, height: 820 });
  const visited = new Set<string>();
  const overflow: string[] = [];
  for (const t of templates) {
    const layout = artDirection[t.id]![0];
    await page.setContent(
      await readFile("../../artifacts/preview/" + t.id + ".html", "utf8"),
    );
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      )
    )
      overflow.push(t.id);
    if (!visited.has(layout)) {
      visited.add(layout);
      await page.screenshot({
        path: "../../artifacts/mobile/" + layout + ".png",
        fullPage: true,
      });
    }
  }
  expect(visited.size).toBe(13);
  expect(overflow).toEqual([]);
});
