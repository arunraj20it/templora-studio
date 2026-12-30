import { z } from "zod";
export const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const line = z
  .string()
  .trim()
  .min(1)
  .max(250)
  .regex(/^[^\r\n]+$/);
const color = z.string().regex(/^#[a-f0-9]{6}$/i);
export const url = z
  .url({ protocol: /^https$/ })
  .refine(
    (v) =>
      !/[\s<>"'\\{}]/.test(v) &&
      URL.canParse(v) &&
      !new URL(v).username &&
      !new URL(v).password,
    "Expected an HTTPS URL without credentials",
  );
export const themeSchema = z.strictObject({
  version: z.literal(1),
  id,
  name: line,
  brand: z.strictObject({ companyName: line, logo: url.optional() }),
  colors: z.strictObject({
    primary: color,
    secondary: color,
    background: color,
    text: color,
  }),
  typography: z.strictObject({
    fontFamily: z.enum(["Arial", "Georgia", "Verdana", "Tahoma"]),
  }),
  radius: z.int().min(0).max(32).default(12),
  footer: line.optional(),
});
const content = z.string().min(1).max(5000);
const link = z.union([
  url,
  z.string().regex(/^\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}$/),
]);
const block = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.enum(["header", "text", "otp", "card", "footer", "html"]),
    text: content,
  }),
  z.strictObject({ type: z.literal("button"), text: line, url: link }),
  z.strictObject({ type: z.literal("image"), alt: line, url: link }),
  z.strictObject({ type: z.enum(["brand", "divider", "signature"]) }),
  z.strictObject({
    type: z.literal("spacer"),
    height: z.int().min(1).max(100),
  }),
]);
const key = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/)
  .refine((k) => !(k in Object.prototype));
export const templateSchema = z
  .strictObject({
    version: z.literal(1),
    id,
    name: line,
    category: z.enum([
      "authentication",
      "communication",
      "commerce",
      "business",
    ]),
    description: line,
    theme: id,
    subject: line,
    variables: z.record(
      key,
      z.strictObject({
        required: z.boolean(),
        default: z.string().max(2000).optional(),
        example: z.string().max(2000).optional(),
      }),
    ),
    blocks: z.array(block).min(1).max(80),
  })
  .superRefine((t, ctx) => {
    for (const s of [
      t.subject,
      ...t.blocks.flatMap((b) => [
        "text" in b ? b.text : "",
        "url" in b ? b.url : "",
        "alt" in b ? b.alt : "",
      ]),
    ]) {
      for (const [, k] of s.matchAll(/\{\{(\w+)\}\}/g))
        if (!Object.hasOwn(t.variables, k!))
          ctx.addIssue({
            code: "custom",
            message: "Undeclared variable: " + k,
          });
      if (/\{\{|\}\}/.test(s.replace(/\{\{\w+\}\}/g, "")))
        ctx.addIssue({ code: "custom", message: "Invalid placeholder" });
    }
  });
export const dataSchema = z.record(
  key,
  z.union([z.string().max(2000), z.number(), z.boolean()]),
);
export type Template = z.infer<typeof templateSchema>;
export type Theme = z.infer<typeof themeSchema>;
export type Data = z.infer<typeof dataSchema>;
export interface TemplateProvider {
  generate(prompt: string): Promise<unknown>;
}
