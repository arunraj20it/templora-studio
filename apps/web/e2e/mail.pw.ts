import { test, expect } from "@playwright/test";
import { createServer, type AddressInfo } from "node:net";
import { once } from "node:events";

test("verify and submit one template through Nodemailer to a loopback capture inbox", async ({
  page,
}) => {
  const messages: string[] = [];
  const server = createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost SMTP test\r\n");
    let buffer = "",
      body: string[] | undefined;
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (buffer.includes("\r\n")) {
        const end = buffer.indexOf("\r\n");
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (body) {
          if (line !== ".") {
            body.push(line);
            continue;
          }
          messages.push(body.join("\n"));
          body = undefined;
          socket.write("250 captured\r\n");
        } else if (line.startsWith("EHLO")) socket.write("250 localhost\r\n");
        else if (line === "DATA") {
          body = [];
          socket.write("354 continue\r\n");
        } else if (line === "QUIT") {
          socket.end("221 goodbye\r\n");
          return;
        } else socket.write("250 OK\r\n");
      }
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await page.goto("/");
    await page.getByRole("link", { name: "Test email" }).click();
    await page.screenshot({ path: "../../artifacts/test-email-settings.png" });
    await page.getByLabel("Mail provider").selectOption("local");
    await page
      .getByLabel("SMTP port")
      .fill(String((server.address() as AddressInfo).port));
    await page.getByLabel("From address").fill("sender@example.com");
    await page.getByLabel("To address").fill("inbox@example.com");
    await page.getByText("Verify connection").click();
    await expect(
      page.getByText("Connection verified. No email sent."),
    ).toBeVisible();
    expect(messages).toHaveLength(0);
    await page.getByRole("link", { name: "Templates", exact: true }).click();
    await page.getByTitle("Preview", { exact: true }).first().click();
    await page.getByRole("button", { name: "Test email" }).click();
    await page.getByText("Review test", { exact: true }).click();
    await expect(page.getByText("[Test] Your sign-in code")).toBeVisible();
    expect(messages).toHaveLength(0);
    await page.getByText("Send test email", { exact: true }).click();
    await expect(page.getByText(/SMTP server accepted/)).toBeVisible();
    expect(messages).toHaveLength(1);
    for (const value of [
      "Subject: [Test] Your sign-in code",
      "sender@example.com",
      "inbox@example.com",
      "multipart/alternative",
      "text/plain",
      "text/html",
      "482913",
    ])
      expect(messages[0]).toContain(value);
  } finally {
    server.close();
  }
});
test("SMTP passwords are ephemeral and invalid recipients cannot pass review", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Edit Sign-in code" }).click();
  await page.getByRole("button", { name: "Test email" }).click();
  await page.getByLabel("From address").fill("sender@example.com");
  await page.getByLabel("To address").fill("one@example.com,two@example.com");
  await page.getByLabel("Gmail app password").fill("fake-app-password");
  await page.getByText("Review test", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("one valid");
  await page.getByLabel("Mail provider").selectOption("smtp");
  await expect(page.getByLabel("SMTP password")).toHaveValue("");
  await page.getByLabel("SMTP host").fill("smtp.example.com");
  await page.getByLabel("SMTP password").fill("fake-password");
  await page.reload();
  await page.getByRole("button", { name: "Test email" }).click();
  await expect(page.getByLabel("Gmail app password")).toHaveValue("");
  await expect(page.getByLabel("From address")).toHaveValue("");
});
test("Ollama timeout persists and a pending connection test is cancellable", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "AI providers" }).click();
  const field = page.getByRole("spinbutton");
  await expect(field).toHaveValue("15");
  await field.fill("45");
  await page.locator("fieldset input[list]").fill("fixture");
  await page.getByText("Save connection").click();
  await expect(page.getByText("Ollama · Default")).toBeVisible();
  await page.reload();
  await expect(field).toHaveValue("45");
  await page.route("**/api/tags", async (route) => {
    await page.waitForTimeout(2500).catch(() => {});
    await route.abort().catch(() => {});
  });
  await page.getByText("Test connection").click();
  await expect(page.getByText(/45 min limit/)).toBeVisible();
  await page.getByText("Cancel").click();
  await expect(page.getByText("Request cancelled.")).toBeVisible();
});
