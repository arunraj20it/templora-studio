import { readFile } from "node:fs/promises";
import { renderTemplate } from "@arunraj.today/templora-core";
import { themes } from "@arunraj.today/templora-themes";
import { test, expect } from "@playwright/test";
test("edit, save and reload a custom OTP copy", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Browse all").click();
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByRole("button", { name: "Heading", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Content", exact: true })
    .fill("Verify your account");
  await page.getByRole("button", { name: "Button", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Button text", exact: true })
    .fill("Continue");
  await page
    .getByRole("spinbutton", { name: "Radius", exact: true })
    .fill("22");
  await page.locator(".props select").first().selectOption("grove");
  await page.screenshot({ path: "../../artifacts/editor.png" });
  await page.getByTitle("Mobile", { exact: true }).click();
  await expect(page.frameLocator("iframe").getByText("Continue")).toBeVisible({
    timeout: 12000,
  });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Saved");
  await page.reload();
  await expect(
    page.getByText("Verify your account", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Continue", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Template JSON", { exact: true }).click();
  const path = await (await download).path();
  const doc = JSON.parse(await readFile(path, "utf8"));
  expect(doc.theme).toBe("grove");
  const output = await renderTemplate(doc, themes[1], { otp: "123456" });
  expect(output.html).toContain("22px");
  expect(output.text).toContain("Verify your account");
  await page.getByTitle("Close").click();
  await page.getByTitle("Back to templates").click();
  await page.locator("input[type=file]").setInputFiles({
    name: "design.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await expect(
    page.getByText("Verify your account", { exact: true }),
  ).toBeVisible();
});
