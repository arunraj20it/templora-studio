import {
  designSchema,
  paletteSchema,
  upgradeTemplate,
  type Design,
  type Palette,
  type NodeBlock,
} from "@arunraj.today/templora-core/design";
import { z } from "zod";
import { uid } from "../../lib/catalog";
import { connect, identity, keys, type Config } from "./providers";
import { routes } from "./ollama";
import { outlineGuide, outlineFormat, expandOutline } from "./structured";
import { guide, editGuide } from "./prompts";
export function decode(text: string) {
  if (text.length > 262144)
    throw Error("Response too large. Request fewer blocks.");
  try {
    return JSON.parse(
      text
        .trim()
        .replace(/^\x60{3}(?:json)?\s*/i, "")
        .replace(/\s*\x60{3}$/, ""),
    ) as unknown;
  } catch {
    throw Error(
      "Invalid JSON. Ask for a shorter structured template or enable JSON mode.",
    );
  }
}
export function unwrap(nodes: NodeBlock[]): NodeBlock[] {
  return nodes.flatMap((n) =>
    "columns" in n ? [n, ...n.columns.flat()] : [n],
  );
}
export function guard(doc: Design, existing?: Design) {
  const nodes = unwrap(doc.blocks);
  for (const n of nodes)
    if (
      "content" in n &&
      n.content.type === "html" &&
      !existing?.blocks.some((b) => JSON.stringify(b) === JSON.stringify(n))
    )
      throw Error(
        "AI cannot create custom HTML. Request text or layout blocks instead.",
      );
  return doc;
}
export async function ask(
  c: Config,
  prompt: string,
  signal: AbortSignal,
  mode: "design" | "edit" = "design",
  report?: (message: string) => void,
) {
  const key = keys.get(identity(c));
  if (key && prompt.includes(key))
    throw Error("Remove credentials from your request.");
  const structured =
    mode === "design" &&
    c.kind === "ollama" &&
    c.json &&
    routes(c.base).mode !== "compatible";
  const instructions = structured
    ? outlineGuide
    : mode === "edit"
      ? editGuide
      : guide;
  const text = await connect(c, key, signal, undefined, report).generate(
    prompt,
    structured ? outlineFormat : undefined,
    instructions,
  );
  if (signal.aborted) throw Error("Request cancelled.");
  const value = decode(text);
  if (structured && value && typeof value === "object" && !("version" in value))
    return expandOutline(value);
  return value;
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// Translate common model shorthand without changing the import schema.
function normalizeContent(content: Record<string, unknown>) {
  const { type, ...fields } = content;
  if (
    type === "otp" &&
    typeof fields.code === "string" &&
    !("text" in fields)
  ) {
    const { code, ...rest } = fields;
    return { type, text: code, ...rest };
  }
  if (type === "button" || type === "cta") {
    const { label, href, ...rest } = fields;
    if (
      (label !== undefined && "text" in rest) ||
      (href !== undefined && "url" in rest)
    )
      return content;
    return { type: "button", text: label, url: href, ...rest };
  }
  if (type !== "list" && type !== "checklist" && type !== "text")
    return content;
  const { items, text, ...rest } = fields;
  if (items !== undefined && text !== undefined) return content;
  const lines = items ?? text;
  if (items === undefined && typeof text === "string")
    return { type: "text", text, ...rest };
  if (!Array.isArray(lines) || !lines.length || lines.length > 80)
    return content;
  const bullets: string[] = [];
  for (const item of lines) {
    const line =
      record(item) && Object.keys(item).length === 1 ? item.text : item;
    if (typeof line !== "string" || !line.trim()) return content;
    bullets.push("• " + line.trim().replace(/^(?:[-*•✓✔]|☐)\s+/, ""));
  }
  return { type: "text", text: bullets.join("\n"), ...rest };
}

function normalizeNodes(value: unknown, sections = true): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((node: unknown) => {
    if (!record(node)) return node;
    const result = { ...node };
    if (record(node.content)) result.content = normalizeContent(node.content);
    if (record(node.style)) {
      const style = { ...node.style };
      for (const field of ["color", "background", "borderColor"]) {
        if (!Object.hasOwn(style, field)) continue;
        const raw = style[field];
        const hex = typeof raw === "string" ? raw.trim().replace(/^#/, "") : "";
        if (/^[0-9a-f]{3}$/i.test(hex))
          style[field] = "#" + hex.replace(/./g, "$&$&");
        else if (/^[0-9a-f]{6}$/i.test(hex)) style[field] = "#" + hex;
        else if (/^[0-9a-f]{6}ff$/i.test(hex))
          style[field] = "#" + hex.slice(0, 6);
        else delete style[field];
      }
      result.style = style;
    }
    if (sections && Array.isArray(node.columns))
      result.columns = node.columns.map((column: unknown) =>
        normalizeNodes(column, false),
      );
    return result;
  });
}
export function generated(
  raw: unknown,
  p: Palette,
  category: Design["category"],
) {
  const parsed = guard(
    upgradeTemplate(
      record(raw) && raw.version === 2
        ? { ...raw, blocks: normalizeNodes(raw.blocks) }
        : raw,
    ),
  );
  return designSchema.parse({ ...parsed, category, theme: p.id, id: uid() });
}
export function review(doc: Design, p: Palette) {
  const destinations = Array.from(
    new Set(JSON.stringify([doc, p]).match(/https?:\/\/[^"\\\s]+/g) ?? []),
  );
  return (
    !destinations.length ||
    confirm(
      "Review these external addresses before opening the design. Images may load automatically.\n" +
        destinations.join("\n"),
    )
  );
}
const changes = z.strictObject({
  updates: z
    .array(
      z.strictObject({
        id: z.string(),
        text: z.string().optional(),
        style: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .max(80)
    .default([]),
  append: z.array(z.unknown()).max(12).default([]),
  colors: paletteSchema.shape.colors.partial().optional(),
  variables: designSchema.shape.variables.optional(),
});
export function propose(raw: unknown, doc: Design, p: Palette, scope: string) {
  const patch = changes.parse(
      record(raw)
        ? {
            ...raw,
            updates: normalizeNodes(raw.updates),
            append: normalizeNodes(raw.append),
          }
        : raw,
    ),
    next = structuredClone(doc),
    nodes = unwrap(next.blocks),
    target = nodes.find((n) => n.id === scope);
  if (
    scope &&
    (!target || patch.colors || patch.append.length || patch.variables)
  )
    throw Error(
      "Selected-block mode only accepts changes to that block or its children.",
    );
  const allowed = target ? unwrap([target]) : nodes;
  for (const update of patch.updates) {
    const n = allowed.find((item) => item.id === update.id);
    if (!n) throw Error("Model referenced a block outside the selection.");
    if (update.text !== undefined) {
      if (
        !("content" in n) ||
        !("text" in n.content) ||
        n.content.type === "html"
      )
        throw Error("This block cannot accept a text change.");
      n.content.text = update.text;
    }
    if (update.style) n.style = { ...n.style, ...update.style };
  }
  for (const [k, value] of Object.entries(patch.variables ?? {})) {
    if (Object.hasOwn(next.variables, k))
      throw Error("Cannot overwrite existing variable definitions.");
    next.variables[k] = value;
  }
  const theme = patch.colors
    ? paletteSchema.parse({
        ...p,
        id: uid(),
        name: p.name.slice(0, 230) + " · AI",
        colors: { ...p.colors, ...patch.colors },
      })
    : p;
  const design = guard(
    designSchema.parse({
      ...next,
      theme: theme.id,
      blocks: [...next.blocks, ...patch.append],
    }),
    doc,
  );
  if (JSON.stringify(design) === JSON.stringify(doc))
    throw Error("No changes returned.");
  return {
    design,
    theme,
    summary: patch.updates
      .map(
        (u) =>
          u.id +
          ": " +
          [
            ...(u.text !== undefined ? ["text"] : []),
            ...Object.keys(u.style ?? {}),
          ].join(", "),
      )
      .concat(
        patch.append.length ? ["Add " + patch.append.length + " blocks"] : [],
        patch.colors ? ["Create custom theme"] : [],
      ),
  };
}
function issueMessage(
  issue: z.core.$ZodIssue,
  prefix: PropertyKey[] = [],
): string {
  const path = [...prefix, ...issue.path];
  const field = path.join(".") || "Template";
  if (issue.code === "invalid_union") {
    if (path.at(-1) === "url")
      return field + " — Use an HTTPS URL or a declared {{urlVariable}}.";
    if (path.at(-1) === "type")
      return (
        field +
        " — Unsupported block type. Use text for lists, otp for codes and button for actions."
      );
    // The block union tries a leaf first and a section second.
    const [leaf, section] = issue.errors;
    const hasColumns = leaf?.some(
      (i) => i.code === "unrecognized_keys" && i.keys.includes("columns"),
    );
    const detail = (hasColumns ? section : leaf)?.[0];
    if (detail) return issueMessage(detail, path);
  }
  return field + " — " + issue.message;
}
export function problem(e: unknown) {
  if (e instanceof z.ZodError)
    return e.issues
      .slice(0, 4)
      .map((i) => issueMessage(i))
      .join("\n");
  return e instanceof Error ? e.message : "Request failed.";
}
