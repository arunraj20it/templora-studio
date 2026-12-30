import { test, expect } from "@playwright/test";
test("local image survives reload and export requires public URL", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("New email").click();
  await page.getByRole("button", { name: "Image", exact: true }).click();
  await page.getByText("Upload or choose image").click();
  page.once("dialog", async (d) => {
    console.log(d.message());
    await d.dismiss();
  });
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Local");
  await dialog
    .getByRole("textbox", { name: "Alternative text" })
    .fill("Test logo");
  await dialog.locator("input[type=file]").setInputFiles({
    name: "image.png",
    mimeType: "image/png",
    buffer: await page.screenshot({
      clip: { x: 0, y: 0, width: 100, height: 100 },
    }),
  });
  await dialog.getByText("Add image", { exact: true }).click();
  await expect(page.locator(".email img")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("status")).toHaveText(
    "Saved",
  );
  await page.reload();
  await expect(page.locator(".email img")).toBeVisible();
  await page.getByText("Export", { exact: true }).click();
  await dialog.getByText("HTML", { exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("HTTPS");
  const pending = page.waitForEvent("download");
  await dialog.getByText("Editable project", { exact: true }).click();
  const file = await pending;
  const fresh = await page.context().browser()!.newPage();
  try {
    await fresh.goto(new URL(page.url()).origin);
    await fresh.locator("input[type=file]").setInputFiles({
      name: file.suggestedFilename(),
      mimeType: "application/json",
      buffer: await (
        await import("node:fs/promises")
      ).readFile(await file.path()),
    });
    await expect(fresh.locator(".email img")).toBeVisible();
    await expect
      .poll(() =>
        fresh
          .locator(".email img")
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBe(100);
  } finally {
    await fresh.close();
  }
});
test("save a linked block, add a copy, confirm global update and detach", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("New email").click();
  await page.getByText("Your heading").click();
  page.once("dialog", (dialog) => dialog.accept("Shared title"));
  await page.getByText("Save component").click();
  await page.getByText("Linked", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Content", exact: true })
    .fill("Shared text");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Update linked copies").click();
  await expect(
    page.locator(".email").getByText("Shared text", { exact: true }),
  ).toHaveCount(2);
  await page
    .locator(".email")
    .getByText("Shared text", { exact: true })
    .first()
    .click();
  await page.getByText("Detach", { exact: true }).click();
  await expect(page.getByText("Save component")).toBeVisible();
});
