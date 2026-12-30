import type { Design } from "@arunraj.today/templora-core/design";
export function example(doc: Design, language: string, subject: string) {
  const file = doc.id;
  if (language === "node")
    return `// Save beside ${file}.templora.json. Use the matching Templora SDK build.
import { readFile } from "node:fs/promises"
import { renderTemplate } from "@arunraj.today/templora-core"
import nodemailer from "nodemailer"
const {template,theme,images} = JSON.parse(await readFile(new URL("./${file}.templora.json",import.meta.url),"utf8"))
if (images?.length) throw Error("Use public HTTPS images before rendering.")
const samples = Object.fromEntries(Object.entries(template.variables).map(([key,v])=>[key,v.example ?? v.default ?? ""]))
export const buildEmail = data => renderTemplate(template,theme,data)
const email = await buildEmail(samples)
const transport = nodemailer.createTransport({streamTransport:true,buffer:true})
const result = await transport.sendMail({from:"sender@example.com",to:"preview@example.com",...email})
console.log("Local MIME bytes",result.message.length)
// Express route for a trusted preview app. No delivery by default.
export function registerPreview(app) {
  app.get("/email-preview", async (_req,res) => {
    res.set("Content-Security-Policy","sandbox; default-src 'none'; style-src 'unsafe-inline'")
    res.type("html").send((await buildEmail(samples)).html)
  })
}
`;
  return `# Download both rendered HTML and plain text beside this script.
from pathlib import Path
from email.message import EmailMessage
import os, smtplib, ssl

folder = Path(__file__).resolve().parent
html = (folder / "${file}.html").read_text(encoding="utf-8")
text = (folder / "${file}.txt").read_text(encoding="utf-8")
message = EmailMessage()
message["Subject"] = ${JSON.stringify(subject)}
message["From"] = os.getenv("EMAIL_FROM", "sender@example.com")
message["To"] = os.getenv("EMAIL_TO", "preview@example.com")
message.set_content(text)
message.add_alternative(html, subtype="html")

def deliver():
    # Call explicitly only with configured credentials and an authorized inbox.
    with smtplib.SMTP(os.environ["SMTP_HOST"], 587, timeout=20) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        smtp.send_message(message)

def flask_preview():
    from flask import Response
    return Response(html, mimetype="text/html", headers={"Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'"})

def django_preview(request):
    from django.http import HttpResponse
    return HttpResponse(html, content_type="text/html", headers={"Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'"})

if __name__ == "__main__":
    (folder / "${file}.eml").write_bytes(message.as_bytes())
`;
}
export async function clipboard(format: string, html: string, text: string) {
  if (!navigator.clipboard)
    throw Error("Clipboard unavailable. Download the file instead.");
  if (format === "copy") return navigator.clipboard.writeText(html);
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard.write)
    throw Error("Rich copy unavailable. Download HTML instead.");
  await navigator.clipboard.write([
    new ClipboardItem({
      "text/html": new Blob([html], { type: "text/html" }),
      "text/plain": new Blob([text], { type: "text/plain" }),
    }),
  ]);
}
