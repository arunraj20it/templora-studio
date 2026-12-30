import { test, expect, type Page } from "@playwright/test";
// Explicit opt-in only. No credentials, saved workspace data, or real customer information.
const base = process.env.TEMPLORA_OLLAMA_TEST_URL;
if (base)
  test("live Ollama generates and revises a synthetic email", async ({
    page,
  }) => {
    test.setTimeout(480_000);
    page.setDefaultTimeout(12000);
    const model = process.env.TEMPLORA_OLLAMA_TEST_MODEL?.trim();
    await page.goto("/");
    const local = new URL(page.url()).origin;
    await page.route("**/*", (route) => {
      const origin = new URL(route.request().url()).origin;
      if (origin !== local && origin !== new URL(base).origin)
        return route.abort();
      return route.continue();
    });
    page.on("dialog", (d) => d.accept());
    await page.getByRole("link", { name: "AI providers" }).click();
    await page.getByLabel("Server URL").fill(base);
    await page.getByText("Test connection", { exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Connected", {
      timeout: 35000,
    });
    if (model) await page.locator("fieldset input[list]").fill(model);
    if (process.env.TEMPLORA_OLLAMA_THINKING === "off")
      await page.getByLabel("Thinking mode").selectOption("off");
    if (process.env.TEMPLORA_OLLAMA_STREAM === "1")
      await page.getByLabel("Request streaming responses").check();
    await page.getByText("Test model", { exact: true }).click();
    await expect(page.getByRole("status")).toContainText("valid JSON", {
      timeout: 90000,
    });
    await page.getByText("Save connection").click();
    await expect(page.getByText("Ollama · Default")).toBeVisible();
    await page.getByText("Open generator", { exact: false }).click();
    await page
      .locator("textarea")
      .fill(
        "Write a welcome email for the sample company with a short checklist and a button to https://example.com/welcome.",
      );
    await page.getByText("Generate email", { exact: true }).click();
    await check(page, ".email");
    console.log("Generated welcome draft");
    const title = page.locator('.email [aria-label="header"]').first();
    await title.click();
    await page.getByText("Ask AI").click();
    await page
      .getByRole("dialog")
      .locator("textarea")
      .fill('Set only the heading text to "Welcome aboard"');
    await page.getByText("Suggest changes").click();
    await check(page, 'button:has-text("Apply changes")');
    await page.getByText("Apply changes").click();
    await expect(title).toContainText("Welcome aboard");
    await page.getByTitle("Mobile", { exact: true }).click();
    await expect(
      page
        .frameLocator("iframe")
        .getByText(/Welcome aboard/)
        .first(),
    ).toBeVisible({ timeout: 20000 });
    console.log("Rendered edited heading");
    for (const [category, style, prompt] of [
      [
        "authentication",
        "Minimal",
        "Create a short sign-in email using an OTP block with {{otp}} and example 482913. Include expiry and a security note.",
      ],
      [
        "commerce",
        "Bold",
        "Confirm an order for a notebook with order number EX-42 and total $18. Include a button to https://example.com/orders.",
      ],
      [
        "business",
        "Editorial",
        "Invite a team to a project review on Tuesday at 10 AM. Use two columns for agenda and meeting details.",
      ],
    ] as const) {
      await page.getByTitle("Back to templates").click();
      await page.getByRole("link", { name: "AI generator" }).click();
      await page
        .getByRole("combobox", { name: "Category", exact: true })
        .selectOption(category);
      await page
        .getByRole("combobox", { name: "Style", exact: true })
        .selectOption(style);
      console.log("Generating", category);
      await page.locator("textarea").fill(prompt);
      await page.getByText("Generate email", { exact: true }).click();
      await check(page, ".email");
      await page.getByTitle("Mobile", { exact: true }).click();
      await expect(
        page.frameLocator("iframe").locator("h1").first(),
      ).toBeVisible({ timeout: 20000 });
      console.log("Rendered", category, style);
    }
  });
async function check(page: Page, selector: string) {
  const target = page.locator(selector).first();
  const error = page.getByRole("alert").first();
  await target.or(error).first().waitFor({ timeout: 180000 });
  if (await error.isVisible())
    throw Error((await error.textContent()) ?? "Live generation failed");
}
