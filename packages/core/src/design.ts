import { z } from "zod";
import { templateSchema, themeSchema, id, url } from "./schema.js";
import { compositionFor } from "@arunraj.today/templora-templates";
import { compose } from "./composition.js";
const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const px = z.int().min(0).max(100);
const font = themeSchema.shape.typography.shape.fontFamily;
const width = z.int().min(320).max(800);
export const styleSchema = z
  .strictObject({
    tone: z
      .enum(["accent", "ink", "tint", "paper", "rule", "highlight", "outline"])
      .optional(),
    color,
    background: color,
    fontFamily: font,
    fontSize: z.int().min(8).max(72),
    weight: z.enum(["400", "500", "600", "700"]),
    lineHeight: z.number().min(1).max(3),
    align: z.enum(["left", "center", "right"]),
    padding: px,
    radius: px,
    border: px,
    borderColor: color,
    spacing: px,
    width: z.int().min(1).max(800),
    height: z.int().min(1).max(800),
    margin: px,
    level: z.enum(["h1", "h2", "h3", "h4"]),
  })
  .partial();
const leaf = templateSchema.shape.blocks.element;
const base = z.strictObject({
  id,
  style: styleSchema.optional(),
  href: url.optional(),
  expiry: z.string().max(250).optional(),
  links: z
    .array(z.strictObject({ label: z.string().min(1).max(80), url }))
    .max(10)
    .optional(),
});
const item = base.extend({ content: leaf });
const section = base.extend({
  columns: z.array(z.array(item).max(80)).min(1).max(3),
});
export const designSchema = z
  .strictObject({
    ...templateSchema.shape,
    version: z.literal(2),
    width: width.optional(),
    blocks: z
      .array(z.union([item, section]))
      .min(1)
      .max(80),
    variables: z.record(
      z.string(),
      templateSchema.shape.variables.valueType.extend({
        label: z.string().max(100).optional(),
      }),
    ),
  })
  .superRefine((d, ctx) => {
    const nodes = d.blocks.flatMap((b) =>
      "columns" in b ? [b, ...b.columns.flat()] : [b],
    );
    if (
      nodes.length > 80 ||
      new Set(nodes.map((n) => n.id)).size !== nodes.length
    )
      ctx.addIssue({ code: "custom", message: "Use up to 80 unique blocks" });
    const blocks = nodes.flatMap((b) => ("content" in b ? [b.content] : []));
    for (const node of nodes)
      if (node.expiry) blocks.push({ type: "text", text: node.expiry });
    const validated = templateSchema.safeParse({
      ...Object.fromEntries(Object.entries(d).filter(([k]) => k !== "width")),
      version: 1,
      variables: Object.fromEntries(
        Object.entries(d.variables).map(([key, v]) => [
          key,
          { required: v.required, example: v.example, default: v.default },
        ]),
      ),
      blocks,
    });
    if (!validated.success)
      ctx.addIssue({
        code: "custom",
        message: validated.error.issues.map((i) => i.message).join(", "),
      });
  });
export const paletteSchema = themeSchema.extend({
  version: z.literal(2),
  brand: themeSchema.shape.brand.extend({
    website: url.optional(),
    contact: z.string().max(250).optional(),
  }),
  colors: themeSchema.shape.colors.extend({
    highlight: color.optional(),
    surface: color,
    muted: color,
    border: color,
  }),
  typography: themeSchema.shape.typography.extend({
    headingSize: z.int().min(8).max(72),
    bodySize: z.int().min(8).max(48),
    weight: z.enum(["400", "500", "600", "700"]),
    lineHeight: z.number().min(1).max(3),
  }),
  button: z.strictObject({ background: color.optional(), color, padding: px }),
  layout: z.strictObject({ width, spacing: px, padding: px }),
});
export type Design = z.infer<typeof designSchema>;
export type Palette = z.infer<typeof paletteSchema>;
export type NodeBlock = Design["blocks"][number];
export type Leaf = z.infer<typeof item>;
export type Style = z.infer<typeof styleSchema>;
// Theme-linked treatments follow palette changes. Local edits always take precedence.
export function resolveStyle(
  style: Style | undefined,
  palette: Palette,
): Style {
  if (!style?.tone) return style ?? {};
  const c = palette.colors;
  const tokens: Record<NonNullable<Style["tone"]>, Style> = {
    accent: { background: c.primary, color: "#ffffff" },
    ink: { background: c.secondary, color: "#ffffff" },
    tint: { background: c.background, color: c.secondary },
    paper: { background: c.surface, color: c.secondary },
    rule: { color: c.primary },
    highlight: { background: c.highlight ?? c.background, color: c.secondary },
    outline: {
      background: c.surface,
      color: c.primary,
      borderColor: c.primary,
    },
  };
  return { ...tokens[style.tone], ...style };
}
export function upgradeTemplate(value: unknown): Design {
  if ((value as { version?: unknown })?.version === 2)
    return designSchema.parse(value);
  const doc = templateSchema.parse(value);
  const base: Design = {
    ...doc,
    version: 2,
    blocks: doc.blocks.map((content, i) => ({ id: "block-" + i, content })),
  };
  const layout = compositionFor(doc);
  return layout ? designSchema.parse(compose(base, layout)) : base;
}
// Auxiliary color for prominent panels. Stored with v2 themes so copies remain portable.
const highlights: Record<string, string> = {
  harbor: "#9DE9F8",
  grove: "#F5DA89",
  ink: "#D2C3FF",
  ember: "#FED47E",
  lagoon: "#ABEBD0",
  plum: "#FFCBAF",
  cobalt: "#D4F779",
  moss: "#FBE890",
  orchid: "#FDC8F2",
  ochre: "#AFE9E2",
  slate: "#BEE1F6",
  ruby: "#FFCEC1",
  ocean: "#FFE293",
  clay: "#CDE6B2",
  spruce: "#CDF593",
  midnight: "#BDFAE2",
  graphite: "#DFEF77",
  berry: "#FFDBC1",
};
export function upgradeTheme(value: unknown): Palette {
  if ((value as { version?: unknown })?.version === 2)
    return paletteSchema.parse(value);
  const t = themeSchema.parse(value);
  return {
    ...t,
    version: 2,
    colors: {
      ...t.colors,
      highlight: Object.hasOwn(highlights, t.id)
        ? highlights[t.id]
        : t.colors.background,
      surface: "#ffffff",
      muted: "#64748b",
      border: "#e2e8f0",
    },
    typography: {
      ...t.typography,
      headingSize: 29,
      bodySize: 16,
      weight: "400",
      lineHeight: 1.55,
    },
    button: { color: "#ffffff", padding: 15 },
    layout: { width: 600, spacing: 26, padding: 8 },
  };
}
