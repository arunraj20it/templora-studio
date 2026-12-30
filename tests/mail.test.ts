import { it, expect, vi } from "vitest";
import nodemailer from "nodemailer";
import { createTemploraTransport } from "@arunraj.today/templora-nodemailer";
import { previewData } from "@arunraj.today/templora-templates";
import { Templora } from "@arunraj.today/templora-core";
const from = "sender@example.com",
  to = "recipient@example.com";
it("uses the same renderer for every helper and alternate layout", async () => {
  const sendMail = vi.fn(async () => 42);
  const mail = createTemploraTransport({ from, transporter: { sendMail } });
  for (const [method, id] of [
    ["sendOtpEmail", "otp-verification"],
    ["sendVerificationEmail", "account-verification"],
    ["sendWelcomeEmail", "welcome"],
    ["sendPasswordResetEmail", "password-reset"],
    ["sendOrderConfirmationEmail", "order-confirmation"],
    ["sendOtpEmail", "otp-compact"],
  ] as const) {
    const data = previewData(id);
    expect(
      await mail[method]({
        to,
        data,
        template: id === "otp-compact" ? id : undefined,
      }),
    ).toBe(42);
    expect(sendMail).toHaveBeenLastCalledWith({
      from,
      to,
      ...(await new Templora().render(id, data)),
    });
  }
  await expect(mail.sendOtpEmail({ to, data: {} })).rejects.toThrow(/otp/);
  expect(sendMail).toHaveBeenCalledTimes(6);
});
it("creates real MIME offline and propagates delivery failures", async () => {
  const transporter = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
  });
  const request = { to, data: { otp: "002899" } };
  const result = await createTemploraTransport({
    from,
    transporter,
  }).sendOtpEmail(request);
  expect(result.message.toString()).toMatch(/multipart\/alternative/);
  const broken = createTemploraTransport({
    from,
    transporter: {
      async sendMail() {
        throw new Error("Offline");
      },
    },
  });
  await expect(broken.sendOtpEmail(request)).rejects.toThrow("Offline");
});
