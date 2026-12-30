import nodemailer from "nodemailer";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";
import {
  mailPath,
  mailRequest,
  type MailRequest,
} from "../src/services/mail.ts";

export function localRequest(req: IncomingMessage, header = "x-templora-mail") {
  const host = req.headers.host ?? "";
  const peer = req.socket.remoteAddress;
  return (
    !!peer &&
    ["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(peer) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    ["http://" + host, "https://" + host].includes(req.headers.origin ?? "") &&
    req.headers["sec-fetch-site"] === "same-origin" &&
    req.headers[header] === "1" &&
    req.headers["content-type"] === "application/json"
  );
}
export function transportOptions(s: MailRequest["server"]) {
  return {
    host: s.host,
    port: s.port,
    secure: s.security === "tls",
    requireTLS: s.security === "starttls",
    ignoreTLS: s.security === "capture",
    auth:
      s.security === "capture" ? undefined : { user: s.user, pass: s.password },
    tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" as const },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
  };
}
async function deliver(data: MailRequest) {
  const client = nodemailer.createTransport(transportOptions(data.server));
  try {
    if (data.action === "verify") {
      await client.verify();
      return;
    }
    const { from, to, subject, html, text } = data;
    const result = await client.sendMail({
      from,
      to,
      subject: "[Test] " + subject,
      html,
      text,
      envelope: { from, to: [to] },
    });
    if (!result.accepted?.length) throw new Error("Rejected");
  } finally {
    client.close();
  }
}
function smtpError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "EAUTH")
    return "Authentication failed. Check the username and SMTP or app password.";
  if (code === "ETLS" || code === "ESOCKET")
    return "Secure connection failed. Check the host, port, TLS mode and certificate.";
  if (code === "EENVELOPE")
    return "The server rejected the sender or recipient. Check the addresses and allowed aliases.";
  if (code === "ETIMEDOUT")
    return "SMTP timed out. Check the test inbox before retrying.";
  if (code === "EDNS" || code === "ECONNECTION")
    return "Cannot connect. Check the SMTP host, port and network.";
  return "SMTP did not confirm the request. Check the account settings and inbox before retrying.";
}
export function mailHandler() {
  let active = false;
  let attempts: number[] = [];
  return async (req: IncomingMessage, res: ServerResponse) => {
    const reply = (status: number, message: string) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ message }));
    };
    if (req.method !== "POST" || !localRequest(req))
      return reply(403, "Open Templora on localhost to test mail.");
    if (active) return reply(409, "Another SMTP request is in progress.");
    const now = Date.now();
    attempts = attempts.filter((t) => now - t < 60_000);
    if (attempts.length >= 12)
      return reply(429, "Wait one minute before testing again.");
    active = true;
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 2_000_000)
          return reply(413, "Email exceeds the test size limit.");
        chunks.push(chunk);
      }
      const parsed = mailRequest.safeParse(
        JSON.parse(Buffer.concat(chunks).toString("utf8")),
      );
      if (!parsed.success)
        return reply(
          400,
          "Check the SMTP settings, email addresses and template data.",
        );
      attempts.push(now);
      try {
        await deliver(parsed.data);
        reply(
          200,
          parsed.data.action === "verify"
            ? "Connection verified. No email sent."
            : "The SMTP server accepted the test email. Check your inbox and spam folder.",
        );
      } catch (error) {
        reply(502, smtpError(error));
      }
    } catch {
      reply(400, "Invalid test request.");
    } finally {
      active = false;
    }
  };
}
export function mailPlugin(): Plugin {
  function install(server: ViteDevServer | PreviewServer) {
    const handle = mailHandler();
    server.middlewares.use((req, res, next) => {
      if (req.url !== mailPath) return next();
      void handle(req, res);
    });
  }
  return {
    name: "templora-local-mail",
    configureServer: install,
    configurePreviewServer: install,
  };
}
