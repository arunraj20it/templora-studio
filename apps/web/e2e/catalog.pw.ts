import { test, expect } from "@playwright/test";
test("page through the catalog and edit a filtered scenario", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Browse all").click();
  await expect(page.locator("article")).toHaveCount(18);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText(/19–36 of/)).toBeVisible();
  await page.getByLabel("Category", { exact: true }).selectOption("business");
  await page.getByLabel("Topic", { exact: true }).selectOption("Hiring");
  await expect(page.locator("article")).toHaveCount(10);
  await page.getByLabel("Search templates").fill("interview rescheduled");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByText("Use template").click();
  await expect(page.locator(".email")).toContainText(
    "Your interview time has changed",
  );
  await expect(page.locator(".email")).toContainText("Thursday at 14:00 UTC");
});
