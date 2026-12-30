import { expect, it } from "vitest";
import { templates, previewData, templateTopics } from "@arunraj.today/templora-templates";
import { themes } from "@arunraj.today/templora-themes";
import { Templora, themeSchema } from "@arunraj.today/templora-core";
import { mailRequest } from "../apps/web/src/services/mail";
const studio = new Templora();
it("ships distinct scenario messages with usable examples and actions", () => {
  const additions = templates.filter((t) =>
    Object.hasOwn(templateTopics, t.id),
  );
  expect(additions.length).toBeGreaterThanOrEqual(210);
  expect(new Set(Object.values(templateTopics)).size).toBeGreaterThanOrEqual(
    21,
  );
  for (const key of ["subject", "description"] as const)
    expect(new Set(additions.map((t) => t[key])).size).toBe(additions.length);
  for (const t of additions) {
    const data = previewData(t.id);
    expect(data.actionUrl).toMatch(/^https:\/\//);
    expect(Object.keys(data).length).toBeGreaterThanOrEqual(3);
    for (const k of Object.keys(data))
      expect(JSON.stringify(t.blocks)).toContain("{{" + k + "}}");
  }
});
it("validates all themes and unique designs", () => {
  themes.forEach((t) => themeSchema.parse(t));
  expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
});
it.each(templates)("renders $id for responsive clients", async ({ id }) => {
  const { html, text, subject } = await studio.render(id, previewData(id));
  const request = {
    action: "send",
    from: "sender@example.com",
    to: "inbox@example.com",
    server: {
      host: "127.0.0.1",
      port: 1025,
      security: "capture",
      user: "",
      password: "",
    },
    subject,
    html,
    text,
  };
  expect(mailRequest.safeParse(request).success).toBe(true);
  expect(Buffer.byteLength(JSON.stringify(request))).toBeLessThan(2_000_000);
  expect(html).toContain('role="presentation"');
  expect(html).toContain("mso");
  expect(html).toContain("@media");
  expect(html + text).not.toMatch(/{{|<script|javascript:/i);
  expect(text.length).toBeGreaterThan(50);
});
it("overrides a theme and restricts paths", async () => {
  expect(
    (
      await studio.render(
        "otp-verification",
        { otp: "007899" },
        { theme: "grove" },
      )
    ).text,
  ).toContain("Grove");
  await expect(studio.render("../private")).rejects.toThrow();
  await expect(studio.render("unknown")).rejects.toThrow();
});
