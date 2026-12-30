import { test, expect, type Page } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { templates } from "@arunraj.today/templora-templates";
async function download(page: Page, text: string) {
  const pending = page.waitForEvent("download");
  await page.getByRole("dialog").getByText(text, { exact: true }).click();
  const file = await pending;
  return {
    name: file.suggestedFilename(),
    mimeType: "application/json",
    buffer: await readFile(await file.path()),
  };
}
test("mock Ollama generates a draft and applies a scoped edit with undo", async ({
  page,
}) => {
  page.on("pageerror", (e) => console.log("page error", e.message));
  let count = 0;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-headers": "content-type,authorization",
      "access-control-allow-private-network": "true",
    };
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    const data = request.url().endsWith("tags")
      ? { models: [{ name: "fixture" }] }
      : {
          message: {
            content: JSON.stringify(
              count++
                ? { updates: [{ id: "block-1", text: "New copy" }] }
                : templates[0],
            ),
          },
        };
    return route.fulfill({ json: data, headers });
  });
  await page.goto("/providers");
  await page.getByText("Test connection").click();
  await expect(page.locator("fieldset input[list]")).toHaveValue("fixture");
  await page.getByText("Save connection").click();
  await expect(page.getByText("Ollama · Default")).toBeVisible();
  await page.getByText("Open generator", { exact: false }).click();
  await page.locator("textarea").fill("OTP template");
  await page.getByText("Generate email", { exact: true }).click();
  await page.locator(".email").getByText("Verify your sign-in").click();
  await page.getByText("Ask AI").click();
  await page.getByRole("dialog").locator("textarea").fill("Rewrite this");
  await page.getByText("Suggest changes").click();
  await page.getByText("Apply changes").click();
  await expect(page.locator(".email")).toContainText("New copy");
  await page.getByTitle("Undo").click();
  await expect(page.locator(".email")).toContainText("Verify your sign-in");
});
test("project and examples download, import and organize, collection and history", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByText("Export", { exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.source = String(value.includes("<table"));
        },
        write: async (items: ClipboardItem[]) => {
          document.body.dataset.formatted = items[0]!.types.join(",");
        },
      },
    });
  });
  await page.getByText("Copy HTML source", { exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-source", "true");
  await page.getByText("Copy formatted content", { exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-formatted",
    /text\/html/,
  );
  await download(page, "Template JSON");
  const project = await download(page, "Editable project");
  expect(JSON.parse(project.buffer.toString()).format).toBe("templora-project");
  await mkdir("../../artifacts/integrations", { recursive: true });
  for (const f of [
    project,
    ...(await (async () => {
      const files = [];
      for (const k of [
        "HTML",
        "Plain text",
        "Node.js example",
        "Python example",
      ])
        files.push(await download(page, k));
      return files;
    })()),
  ])
    await writeFile("../../artifacts/integrations/" + f.name, f.buffer);
  await page.getByTitle("Close").click();
  await page.getByTitle("Back to templates").click();
  await page.locator("input[type=file]").setInputFiles(project);
  await page.getByRole("button", { name: "Heading", exact: true }).click();
  await expect(page.locator("header small")).toHaveText("Saved");
  await page.getByTitle("Template actions").click();
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Restore", exact: true })
    .first()
    .click();
  await expect(page.locator(".email")).not.toContainText("New heading");
  await page.getByTitle("Check design").click();
  await expect(page.getByText("Design checks")).toBeVisible();
  await page.getByTitle("Close").click();
  await page.getByTitle("Back to templates").click();
  await page.getByText("My templates", { exact: true }).click();
  await page.getByTitle("Favorite").first().click();
  await page.getByText("Favorites", { exact: true }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByText("Organize").click();
  await page
    .getByRole("dialog")
    .getByLabel("Collection", { exact: true })
    .fill("Product");
  await page.getByText("Save labels").click();
  await expect(page.getByText("Product", { exact: true }).last()).toBeVisible();
  const out = page.waitForEvent("download");
  await page.getByText("Export collection", { exact: false }).click();
  const file = await out;
  await page.locator("input[type=file]").setInputFiles({
    name: "collection.json",
    mimeType: "application/json",
    buffer: await readFile(await file.path()),
  });
  await expect(page.locator("article")).toHaveCount(2);
});
