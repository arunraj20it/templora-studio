import { gallery } from "./gallery.mjs";
import nodemailer from "nodemailer";
import { createTemploraTransport } from "@arunraj.today/templora-nodemailer";
import { mkdir, writeFile } from "node:fs/promises";
import { templates, previewData } from "@arunraj.today/templora-templates";
import { Templora } from "@arunraj.today/templora-core";
const studio = new Templora();
const live = process.argv.includes("--send");
function env(key) {
  if (!process.env[key]) throw new Error("Missing " + key);
  return process.env[key];
}
const port = Number(process.env.SMTP_PORT || 587);
const transporter = nodemailer.createTransport(
  live
    ? {
        host: env("SMTP_HOST"),
        port,
        secure: port === 465,
        requireTLS: true,
        auth: { user: env("SMTP_USER"), pass: env("SMTP_PASSWORD") },
      }
    : { streamTransport: true, buffer: true },
);
const mail = createTemploraTransport({
  transporter,
  templora: studio,
  from: live ? env("EMAIL_FROM") : "studio@example.com",
});
const result = await mail.sendOtpEmail({
  to: live ? env("EMAIL_TO") : "demo@example.com",
  data: { name: "Arun", otp: "482913", expiresIn: "5 minutes" },
});
if (!live) {
  await mkdir("artifacts/preview", { recursive: true });
  await writeFile("artifacts/preview/otp.eml", result.message);
  for (const { id } of templates) {
    const { html, text } = await studio.render(id, previewData(id));
    await writeFile("artifacts/preview/" + id + ".html", html);
    await writeFile("artifacts/preview/" + id + ".txt", text);
  }
  await writeFile("artifacts/preview/index.html", gallery());
  console.log(
    "Saved local previews and MIME message in artifacts/preview. No mail sent.",
  );
} else console.log("SMTP message ID", result.messageId);
