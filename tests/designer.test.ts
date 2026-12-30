import { it, expect } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  upgradeTheme,
  upgradeTemplate,
  designSchema,
  renderTemplate,
  Templora,
} from "@arunraj.today/templora-core";
import { themes } from "@arunraj.today/templora-themes";
import { templates } from "@arunraj.today/templora-templates";
const theme = upgradeTheme(themes[2]),
  template = upgradeTemplate(templates[0]);
it("uses exactly the same validated output for SDK v2 and direct rendering", async () => {
  const dir = await mkdtemp(join(tmpdir(), "designer-"));
  const doc = designSchema.parse({
    ...template,
    width: 680,
    blocks: [
      {
        id: "columns",
        style: { width: 540, radius: 12, border: 1 },
        columns: [
          [
            {
              id: "hello",
              content: { type: "header", text: "Hi {{name}}" },
              style: { level: "h2", fontSize: 28 },
            },
          ],
          [
            {
              id: "test",
              content: {
                type: "button",
                text: "Confirm",
                url: "https://example.com",
              },
              style: {
                radius: 16,
                width: 156,
                height: 48,
                border: 1,
                background: "#0a6759",
              },
            },
          ],
        ],
      },
      {
        id: "image",
        content: {
          type: "image",
          url: "https://example.com/photo.png",
          alt: "View",
        },
        href: "https://example.com",
        style: { width: 320, height: 110, radius: 10, align: "center" },
      },
      {
        id: "otp",
        content: { type: "otp", text: "{{otp}}" },
        expiry: "Expires in {{expiresIn}}",
      },
      { id: "space", content: { type: "spacer", height: 10 } },
      {
        id: "footer",
        content: { type: "signature" },
        links: [{ label: "Help", url: "https://example.com/help" }],
      },
    ],
    theme: theme.id,
  });
  for (const data of [doc, theme])
    await writeFile(join(dir, data.id + ".json"), JSON.stringify(data));
  const sdk = new Templora({ templatesDir: dir, themesDir: dir });
  const output = await sdk.render(doc.id, { otp: "123456" });
  expect(output).toEqual(await renderTemplate(doc, theme, { otp: "123456" }));
  expect(output.html).toContain("680px");
  expect(output.html).toContain("<h2");
  expect(output.html).toContain('alt="View"');
  expect(output.text).toContain("Help: https://example.com/help");
  expect(output.text).toContain("Expires in 5 minutes");
});
it("rejects duplicate IDs, invalid styles and invalid link targets", () => {
  for (const blocks of [
    [template.blocks[0], template.blocks[0]],
    [{ ...template.blocks[0], style: { color: "red;display:none" } }],
    [{ ...template.blocks[0], href: "javascript:alert(1)" }],
  ])
    expect(() => designSchema.parse({ ...template, blocks })).toThrow();
});
it("rejects unfinished URLs without throwing inside safeParse", async () => {
  const { url } = await import("@arunraj.today/templora-core/schema");
  for (const value of ["", "h", "https://", "/relative", "http://example.com"])
    expect(url.safeParse(value).success).toBe(false);
});
