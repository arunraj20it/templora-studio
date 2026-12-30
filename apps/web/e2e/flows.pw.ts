import { test, expect } from "@playwright/test";
import { themes } from "@arunraj.today/templora-themes";
test("pointer drag from library and reorder, undo and reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New email" }).click();
  const tile = page.getByRole("button", { name: "Button", exact: true });
  const pos = await tile.boundingBox(),
    first = page.locator(".email .block").first(),
    box = await first.boundingBox();
  async function drag(x: number, y: number, to: number, top: number) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 9, y + 1);
    await page.mouse.move(to, top, { steps: 12 });
    await page.mouse.up();
  }
  await drag(pos!.x + 10, pos!.y + 10, box!.x + 55, box!.y + 4);
  await expect(first).toContainText("Get started");
  await first.hover();
  const grip = await first
    .getByRole("button", { name: "Drag block" })
    .boundingBox();
  const next = await page.locator(".email .block").last().boundingBox();
  await drag(
    grip!.x + 4,
    grip!.y + 4,
    next!.x + 40,
    next!.y + next!.height + 2,
  );
  await expect(first).toContainText("Your heading");
  await page.keyboard.press("Control+z");
  await expect(first).toContainText("Get started");
  await expect(page.getByRole("banner").getByRole("status")).toHaveText(
    "Saved",
  );
  await page.reload();
  await expect(first).toContainText("Get started");
});
test("theme creation, update, import and export", async ({ page }) => {
  await page.goto("/themes");
  await page.getByText("Create theme").click();
  await page.getByLabel("Theme name").fill("Studio mint");
  await page.getByText("Save theme").click();
  const card = page.locator("article").filter({ hasText: "Studio mint" });
  await card.getByText("Edit", { exact: true }).click();
  await page.getByLabel("Company name").fill("Edited");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Save theme").click();
  await expect(card).toContainText("Edited");
  const promise = page.waitForEvent("download");
  await card.getByTitle("Export theme").click();
  const file = await promise;
  expect(file.suggestedFilename()).toMatch(/json$/);
  await page.locator("input[type=file]").setInputFiles({
    name: "mint.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ ...themes[0], id: "imported", name: "Imported mint" }),
    ),
  });
  await expect(page.getByText("Imported mint")).toBeVisible();
});
test("variables update rendered text and HTML and text downloads", async ({
  page,
}) => {
  await page.goto("/templates");
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByText("Preview data").click();
  await page
    .getByRole("textbox", { name: "example", exact: true })
    .nth(1)
    .fill("000123");
  await page.getByRole("banner").getByText("Text", { exact: true }).click();
  await expect(page.locator("pre")).toContainText("000123");
  await page.getByText("Export", { exact: true }).click();
  for (const name of ["HTML", "Plain text"]) {
    const promise = page.waitForEvent("download");
    await page.getByRole("dialog").getByText(name, { exact: true }).click();
    expect((await promise).suggestedFilename()).toMatch(/html$|txt$/);
  }
});
