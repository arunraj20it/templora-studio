import { z } from "zod";
import { designSchema } from "@arunraj.today/templora-core/design";

// A small model should write the message, not invent editor metadata or block IDs.
const text = z.string();
const copy = z.strictObject({
  type: z.enum(["text", "card", "otp", "footer"]),
  text,
});
const button = z.strictObject({ type: z.literal("button"), text, url: text });
const image = z.strictObject({
  type: z.literal("image"),
  alt: text,
  url: text,
});
const divider = z.strictObject({ type: z.literal("divider") });
const sample = z.strictObject({ key: text, example: text });
const item = z.union([copy, button, image, divider]);
const columns = z.strictObject({
  type: z.literal("columns"),
  left: z.array(item),
  right: z.array(item),
});
export const outline = z.strictObject({
  name: text,
  subject: text,
  heading: text,
  blocks: z.array(z.union([item, columns])),
  variables: z.array(sample),
});
export const outlineFormat = z.toJSONSchema(outline, { target: "draft-7" });
export const outlineGuide = `Write one original email as a JSON object. Use exactly these keys: name, subject, heading, blocks, variables. The app supplies brand, heading and signature blocks. Body blocks are {"type":"text","text":"..."}, card or otp with text, button with text and url, image with alt and url, divider with only type, or columns with left and right arrays of non-column blocks. Use a card with newline-separated steps for checklists. Use HTTPS links. No HTML, scripts, secrets or trackers. Use {{name}} for personalization. For every placeholder include {"key":"name","example":"Sam"} in variables, using string examples. Use [] if none. Never return markup or commentary.`;
export function expandOutline(raw: unknown) {
  const data = outline.parse(raw);
  const variables = Object.fromEntries(
    data.variables.map((v) => [v.key, { required: true, example: v.example }]),
  );
  let i = 0;
  const leaf = (content: unknown) => ({ id: "item-" + ++i, content });
  return designSchema.parse({
    version: 2,
    name: data.name,
    subject: data.subject,
    id: "generated",
    category: "communication",
    description: data.name,
    theme: "harbor",
    variables,
    blocks: [
      leaf({ type: "brand" }),
      leaf({ type: "header", text: data.heading }),
      ...data.blocks.map((b) =>
        b.type === "columns"
          ? {
              id: "section-" + ++i,
              columns: [b.left.map(leaf), b.right.map(leaf)],
            }
          : leaf(b),
      ),
      leaf({ type: "signature" }),
    ],
  });
}
