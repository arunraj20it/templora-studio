import { test, expect } from "@playwright/test";
import { Templora } from "@arunraj.today/templora-core";
test("OTP preview uses the same data as Node", async ({ page }) => {
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("/");
  await expect(page.getByText("Browse all")).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({
    fullPage: true,
    path: "../../artifacts/dashboard.png",
  });
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByTitle("Mobile", { exact: true }).click();
  await expect(page.locator(".preview iframe")).toBeVisible({ timeout: 10000 });
  expect(await page.locator("iframe").getAttribute("srcdoc")).toContain(
    (
      await new Templora().render("otp-verification", {
        otp: "482913",
        name: "Arun",
      })
    ).html,
  );
});
