import { expect, it } from "vitest";
import {
  createTemplora,
  renderEmail,
  createTransport,
  createTemploraTransport,
  listTemplates,
  listThemes,
  getTemplate,
  previewData,
  Templora,
} from "@arunraj.today/templora";

it("renders the catalog with the same subjects, text and HTML as the core SDK", async () => {
  const studio = new Templora();
  const all = listTemplates();
  expect(all.length).toBe(234);
  expect(listThemes()).toHaveLength(18);
  expect(listTemplates("interview rescheduled").length).toBe(1);
  for (const { id } of all) {
    const variables = previewData(id);
    const result = await renderEmail({ template: id, variables });
    expect(result).toEqual(await studio.render(id, variables));
  }
}, 30000);

it("keeps per-call styling isolated, including nested leaves and branding", async () => {
  const options = {
    brand: { companyName: "Northwind" },
    typography: { fontFamily: "Verdana" as const, headingSize: 37 },
    styles: { button: { color: "#112233", background: "#EAD357" } },
  };
  const client = createTemplora(options);
  options.brand.companyName = "Should never appear";
  const data = {
    template: "welcome",
    variables: { name: "Sam", dashboardUrl: "https://example.com/start" },
  };
  const [a, b] = await Promise.all([
    client.renderEmail({
      ...data,
      styles: { button: { background: "#ABC123" } },
    }),
    client.renderEmail(data),
  ]);
  expect(a.html).toContain("#ABC123");
  expect(a.html).toContain("#112233");
  expect(b.html).not.toContain("#ABC123");
  expect(b.html).toContain("#EAD357");
  expect(b.html).toContain("Verdana");
  expect(b.html).toContain("37px");
  expect(b.text).toContain("Northwind");
  expect(b.text).not.toContain("Should never appear");
  const doc = getTemplate("welcome");
  doc.name = "changed";
  expect(getTemplate("welcome").name).not.toBe("changed");
});

it("reports invalid values without silently falling back to demo data", async () => {
  const template = "otp-verification",
    variables = { otp: "004591" };
  await expect(renderEmail({ template })).rejects.toThrow(
    /missing required variable: otp/,
  );
  await expect(
    renderEmail({ template, variables: { ...variables, typo: "x" } }),
  ).rejects.toThrow(/Unknown variable/);
  await expect(
    renderEmail({ template, variables, colors: { primary: "red" } }),
  ).rejects.toThrow();
  await expect(
    renderEmail({ template, variables, theme: "missing" }),
  ).rejects.toThrow(/Unknown theme/);
  await expect(renderEmail({ template: "missing", variables })).rejects.toThrow(
    /Unknown template/,
  );
  await expect(
    renderEmail({
      template: "welcome",
      variables: { dashboardUrl: "javascript:alert(1)" },
    }),
  ).rejects.toThrow();
  const result = await renderEmail({
    template,
    variables: { ...variables, name: "<script>" },
  });
  expect(result.html).not.toContain("<script>");
  expect(result.text).toContain("004591");
});

it("includes the transport and creates MIME without making an SMTP connection", async () => {
  const transporter = createTransport({ streamTransport: true, buffer: true });
  const client = createTemploraTransport({
    transporter,
    from: "sender@example.com",
  });
  const result = await client.sendOtpEmail({
    to: "reader@example.com",
    data: { otp: "013499" },
  });
  expect(result.message.toString()).toContain("multipart/alternative");
});
