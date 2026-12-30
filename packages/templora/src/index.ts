import { z } from "zod";
import nodemailer from "nodemailer";
import {
  dataSchema,
  id,
  paletteSchema,
  renderTemplate,
  styleSchema,
  upgradeTemplate,
  upgradeTheme,
  type Data,
  type Design,
  type Leaf,
  type Palette,
  type Style,
} from "@arunraj.today/templora-core";
import { templates, templateTopics } from "@arunraj.today/templora-templates";
import { themes } from "@arunraj.today/templora-themes";

export * from "@arunraj.today/templora-core";
export { previewData, artDirection } from "@arunraj.today/templora-templates";
export { createTemploraTransport } from "@arunraj.today/templora-nodemailer";
export const createTransport = nodemailer.createTransport;

const blockTypes = [
  "brand",
  "header",
  "text",
  "otp",
  "card",
  "button",
  "image",
  "signature",
  "footer",
  "divider",
  "spacer",
  "section",
] as const;
type BlockType = (typeof blockTypes)[number];
export type EmailStyle = {
  theme?: string;
  brand?: Partial<Palette["brand"]>;
  colors?: Partial<Palette["colors"]>;
  typography?: Partial<Palette["typography"]>;
  footer?: string;
  styles?: Partial<Record<BlockType, Style>>;
};
export type EmailOptions = EmailStyle & { template: string; variables?: Data };
export type Email = { subject: string; html: string; text: string };
const options = z.strictObject({
  theme: id.optional(),
  brand: paletteSchema.shape.brand.partial().optional(),
  colors: paletteSchema.shape.colors.partial().optional(),
  typography: paletteSchema.shape.typography.partial().optional(),
  footer: paletteSchema.shape.footer,
  styles: z.partialRecord(z.enum(blockTypes), styleSchema).optional(),
});
const request = options.extend({
  template: id,
  variables: dataSchema.optional(),
});
const byId = new Map(templates.map((t) => [t.id, t]));
const palettes = new Map(themes.map((t) => [t.id, upgradeTheme(t)]));
const catalog = templates.map(
  ({ id, name, description, category, theme, variables }) => ({
    id,
    name,
    description,
    category,
    theme,
    topic: templateTopics[id] ?? "Essentials",
    required: Object.keys(variables).filter((k) => variables[k]!.required),
  }),
);

/** Find templates by topic, name, ID, category or description. */
export function listTemplates(search = "") {
  const words = search
    .toLowerCase()
    .trim()
    .split(/[\s-]+/);
  return structuredClone(
    catalog.filter((t) => {
      const label = [t.id, t.name, t.description, t.category, t.topic]
        .join(" ")
        .toLowerCase();
      return words.every((w) => label.includes(w));
    }),
  );
}
export function listThemes() {
  return Array.from(palettes.values(), ({ id, name, colors }) => ({
    id,
    name,
    colors: { ...colors },
  }));
}
/** Obtain a fresh editable document, including variable declarations. */
export function getTemplate(template: string): Design {
  const source = byId.get(template);
  if (!source)
    throw Error(
      "Unknown template: " + template + ". Use listTemplates() to find an ID.",
    );
  return upgradeTemplate(source);
}
function applyStyle(doc: Design, defaults: EmailStyle, input: EmailStyle) {
  const font = { ...defaults.typography, ...input.typography };
  function style(type: BlockType, current?: Style) {
    return { ...current, ...defaults.styles?.[type], ...input.styles?.[type] };
  }
  function paint(node: Leaf) {
    const type = node.content.type;
    if (type === "html") return;
    const next = { ...node.style };
    if (font.fontFamily) next.fontFamily = font.fontFamily;
    if (font.lineHeight) next.lineHeight = font.lineHeight;
    if (type === "header" && font.headingSize) next.fontSize = font.headingSize;
    if (type === "text" || type === "card") {
      if (font.bodySize) next.fontSize = font.bodySize;
      if (font.weight) next.weight = font.weight;
    }
    node.style = style(type, next);
  }
  for (const block of doc.blocks) {
    if ("content" in block) paint(block);
    else {
      block.style = style("section", block.style);
      for (const column of block.columns) column.forEach(paint);
    }
  }
}

/** Set shared brand choices once. Individual calls never mutate the defaults. */
export function createTemplora(config: EmailStyle = {}) {
  const defaults = options.parse(config);
  async function renderEmail(input: EmailOptions): Promise<Email> {
    const params = request.parse(input);
    const doc = getTemplate(params.template);
    const theme = params.theme ?? defaults.theme ?? doc.theme;
    const base = palettes.get(theme);
    if (!base)
      throw Error(
        "Unknown theme: " + theme + ". Use listThemes() to find an ID.",
      );
    for (const key of Object.keys(params.variables ?? {})) {
      if (!Object.hasOwn(doc.variables, key))
        throw Error("Unknown variable " + key + " for " + doc.id);
    }
    const brand = { ...base.brand, ...defaults.brand, ...params.brand };
    const changed = !!(
      params.brand?.companyName ?? defaults.brand?.companyName
    );
    const palette: Palette = {
      ...base,
      brand,
      colors: { ...base.colors, ...defaults.colors, ...params.colors },
      typography: {
        ...base.typography,
        ...defaults.typography,
        ...params.typography,
      },
      footer:
        params.footer ??
        defaults.footer ??
        (changed ? brand.companyName : base.footer),
    };
    applyStyle(doc, defaults, params);
    return renderTemplate(doc, palette, params.variables);
  }
  return { renderEmail };
}

export const { renderEmail } = createTemplora();
