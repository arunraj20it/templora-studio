import { test, expect } from "@playwright/test";
test("Gemini model test recovers from HTTP 503 without changing the selected model", async ({
  page,
}) => {
  let attempts = 0;
  await page.route(
    "https://generativelanguage.googleapis.com/**",
    async (route) => {
      const request = route.request();
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type,x-goog-api-key",
      };
      if (request.method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      if (request.method() === "GET")
        return route.fulfill({
          headers,
          json: {
            models: [
              {
                name: "models/fixture",
                supportedGenerationMethods: ["generateContent"],
              },
            ],
          },
        });
      expect(request.url()).toContain("/models/fixture:generateContent");
      if (++attempts === 1)
        return route.fulfill({
          status: 503,
          headers,
          json: { error: { status: "UNAVAILABLE" } },
        });
      await route.fulfill({
        headers,
        json: {
          candidates: [{ content: { parts: [{ text: '{"ready":true}' }] } }],
        },
      });
    },
  );
  await page.goto("/providers");
  await page.getByRole("button", { name: "Google Gemini" }).click();
  await page.locator('input[type="password"]').fill("synthetic-key");
  await page.getByText("Test connection").click();
  await expect(page.locator("fieldset input[list]")).toHaveValue("fixture");
  await page.getByText("Test model").click();
  await expect(page.getByRole("status")).toContainText("HTTP 503");
  await expect(page.getByRole("status")).toContainText("valid JSON");
  expect(attempts).toBe(2);
});
