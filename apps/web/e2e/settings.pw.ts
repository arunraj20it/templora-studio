import { test, expect } from "@playwright/test";
test("saved connections survive reload and clear without sending credentials to storage", async ({
  page,
}) => {
  const bodies: string[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith("/__templora/settings"))
      bodies.push(req.postData() ?? "");
  });
  await page.goto("/mail");
  await page.getByLabel("From address").fill("sender@example.com");
  await page.getByLabel("Gmail app password").fill("fixture-password");
  await page.getByText("Save mail settings").click();
  await expect(page.getByRole("status")).toHaveText("Mail settings saved.");
  await page.goto("/providers");
  await page.getByRole("button", { name: "Google Gemini" }).click();
  await page.locator('input[type="password"]').fill("fixture-token");
  await page.locator("fieldset input[list]").fill("fixture");
  await page.getByText("Save connection").click();
  await expect(page.getByText("Google Gemini · Default")).toBeVisible();
  await page.reload();
  await expect(page.locator('input[type="password"]')).toHaveValue(
    "fixture-token",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Remove", { exact: true }).click();
  await expect(page.locator('input[type="password"]')).toHaveValue("");
  await page.goto("/mail");
  await expect(page.getByLabel("Gmail app password")).toHaveValue(
    "fixture-password",
  );
  await page.getByText("Clear", { exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Saved mail settings cleared.",
  );
  await page.reload();
  await expect(page.getByLabel("Gmail app password")).toHaveValue("");
  expect(bodies.length).toBeGreaterThan(3);
  expect(bodies.join("")).not.toMatch(
    /fixture-token|fixture-password|sender@example/,
  );
  await page.goto("/settings");
  await page.getByLabel("Storage location").selectOption("mongo");
  await page
    .getByLabel("MongoDB connection URL")
    .fill("mongodb://example.org/test");
  await page.getByText("Save storage").click();
  await expect(page.getByRole("status")).toContainText("Check the MongoDB URL");
  await expect(page.getByText("Local JSON", { exact: true })).toBeVisible();
});
test("apply an art direction and preview local alignment", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByText("Design variations").click();
  await page.getByRole("button", { name: "Postcard" }).click();
  await page.getByRole("button", { name: "Heading", exact: true }).click();
  await page.getByRole("button", { name: "Align right", exact: true }).click();
  await page.getByRole("button", { name: "Ask AI" }).click();
  await page.getByLabel("Requested changes").fill("Center the heading");
  await page.getByText("Suggest changes").click();
  await page.getByText("Show original", { exact: true }).click();
  await page.getByText("Show changes", { exact: true }).click();
  await page.getByText("Apply changes").click();
  await expect(
    page.getByRole("button", { name: "Align center", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test("local MongoDB roundtrip and switch back to JSON", async ({ page }) => {
  const uri = process.env.TEMPLORA_FIXTURE_MONGO;
  test.skip(
    !uri?.startsWith("mongodb://127.0.0.1:"),
    "Needs a disposable local MongoDB",
  );
  await page.goto("/settings");
  await page.getByLabel("Storage location").selectOption("mongo");
  await page.getByLabel("MongoDB connection URL").fill(uri!);
  await page.getByText("Test database").click();
  await expect(page.getByRole("status")).toContainText(
    "Read access confirmed",
    { timeout: 15000 },
  );
  await page.getByText("Save storage").click();
  await expect(page.getByRole("status")).toContainText(
    "Settings saved to MongoDB",
  );
  await page.goto("/mail");
  await page.getByLabel("From address").fill("sender@example.com");
  await page.getByLabel("Gmail app password").fill("synthetic-mongo-secret");
  await page.getByText("Save mail settings").click();
  await expect(page.getByRole("status")).toHaveText("Mail settings saved.");
  await page.reload();
  await expect(page.getByLabel("Gmail app password")).toHaveValue(
    "synthetic-mongo-secret",
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goto("/settings");
  await page.getByLabel("Storage location").selectOption("json");
  await page.getByText("Save storage").click();
  await expect(page.getByRole("status")).toContainText(
    "Settings saved to Local JSON",
  );
  await page.goto("/mail");
  await expect(page.getByLabel("Gmail app password")).toHaveValue(
    "synthetic-mongo-secret",
  );
});

test("catalog variation carries through to an editable draft", async ({
  page,
}) => {
  await page.goto("/templates");
  await page
    .getByLabel("Design variation", { exact: true })
    .selectOption({ label: "Midnight" });
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await expect(page.getByLabel("Email width")).toHaveValue("600");
  await page.locator(".email").getByText("Verify your sign-in").click();
  await expect(page.getByLabel("Text color", { exact: true })).toHaveValue(
    "#BDF56C",
  );
  await page.getByText("Auto contrast", { exact: true }).click();
  await expect(page.getByLabel("Text color", { exact: true })).toHaveValue(
    "#FFFFFF",
  );
});
