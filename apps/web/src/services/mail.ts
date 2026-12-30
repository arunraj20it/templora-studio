import { z } from "zod";
const address = z.email().max(254);
const server = z
  .strictObject({
    host: z
      .string()
      .trim()
      .toLowerCase()
      .max(253)
      .regex(
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/,
      ),
    port: z.number().int().min(1).max(65535),
    security: z.enum(["tls", "starttls", "capture"]),
    user: z
      .string()
      .max(320)
      .regex(/^[^\r\n]*$/),
    password: z.string().max(1024),
  })
  .superRefine((s, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (s.security === "capture") {
      if (s.host !== "127.0.0.1" || s.user || s.password || s.port < 1024)
        issue(
          "Local capture requires 127.0.0.1, a port above 1023 and no credentials.",
        );
    } else if (!s.user.trim() || !s.password.trim())
      issue("Enter the SMTP username and password.");
    if (
      s.host === "smtp.gmail.com" &&
      !(
        (s.port === 465 && s.security === "tls") ||
        (s.port === 587 && s.security === "starttls")
      )
    )
      issue("Use TLS on 465 or STARTTLS on 587 for Gmail.");
  });
export const mailRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("verify"), server }),
  z.strictObject({
    action: z.literal("send"),
    server,
    from: address,
    to: address,
    subject: z
      .string()
      .trim()
      .min(1)
      .max(250)
      .regex(/^[^\r\n]+$/),
    html: z.string().min(1).max(1_000_000),
    text: z.string().max(200_000),
  }),
]);
export type MailRequest = z.infer<typeof mailRequest>;
export const mailPath = "/__templora/mail";
