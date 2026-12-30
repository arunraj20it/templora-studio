import { it, expect } from "vitest";
import { renderTemplate, themeSchema, templateSchema } from "@arunraj.today/templora-core";
const theme = {
  version: 1,
  id: "blue",
  name: "Blue",
  brand: { companyName: "Studio" },
  colors: {
    primary: "#006677",
    secondary: "#112233",
    background: "#eefaff",
    text: "#334455",
  },
  typography: { fontFamily: "Arial" },
};
const template = {
  version: 1,
  id: "test",
  name: "Test",
  category: "authentication",
  theme: "blue",
  description: "Test fixture",
  subject: "Hi {{user}}",
  variables: {
    user: { required: true },
    when: { required: false, default: "today" },
  },
  blocks: [{ type: "text", text: "{{user}} joined {{when}}" }],
};
const render = (user = "Sam", blocks: unknown = template.blocks) =>
  renderTemplate({ ...template, blocks }, theme, { user });
it("validates versioned JSON and rejects undeclared variables", async () => {
  expect(templateSchema.parse(JSON.parse(JSON.stringify(template)))).toEqual(
    template,
  );
  expect(() => templateSchema.parse({ ...template, version: 2 })).toThrow();
  await expect(
    render("Sam", [{ type: "text", text: "{{missing}}" }]),
  ).rejects.toThrow(/Undeclared/);
  expect(() =>
    themeSchema.parse({ ...theme, credentials: "secret" }),
  ).toThrow();
  expect(() =>
    themeSchema.parse({
      ...theme,
      brand: { companyName: "x", logo: "javascript:alert(1)" },
    }),
  ).toThrow();
});
it("compiles responsive HTML and text", async () => {
  const email = await render();
  expect(email.html).toContain("<table");
  expect(email.html).toContain("@media");
  expect(email.text).toBe("Sam joined today");
  expect(email.subject).toBe("Hi Sam");
});
it("rejects missing data, header injection and bad URLs", async () => {
  await expect(renderTemplate(template, theme)).rejects.toThrow(/user/);
  await expect(render("x\r\nBcc: y")).rejects.toThrow();
  await expect(
    render("javascript:alert(1)", [
      { type: "button", text: "Open", url: "{{user}}" },
    ]),
  ).rejects.toThrow();
});
it("escapes interpolation and restricts raw HTML", async () => {
  const email = await render("<script>alert(1)</script>", [
    ...template.blocks,
    {
      type: "html",
      text: '<p onclick="x"><strong>{{user}}</strong><script>bad()</script><img src="x"/></p>',
    },
  ]);
  expect(email.html).not.toMatch(/<script|onclick|bad\(\)|<img/i);
  expect(email.html).toContain("&lt;script&gt;");
  expect(email.text).toContain("<script>");
});
