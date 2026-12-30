import {
  designSchema,
  resolveStyle,
  paletteSchema,
  type Palette,
} from "@arunraj.today/templora-core/design";
import { url } from "@arunraj.today/templora-core/schema";
import type { Draft } from "../lib/catalog";
import { all } from "../stores/editor";
function luminance(hex: string) {
  const parts = hex
    .slice(1)
    .match(/../g)
    ?.map((s) => parseInt(s, 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return parts
    ? parts[0]! * 0.2126 + parts[1]! * 0.7152 + parts[2]! * 0.0722
    : 0;
}
export function inspect(
  d: Draft,
  p: Palette,
  assets: { id: string; file?: Blob }[],
) {
  const issues: { message: string; id?: string }[] = [];
  const add = (message: string, id?: string) => issues.push({ message, id });
  for (const result of [
    designSchema.safeParse(d.doc),
    paletteSchema.safeParse(p),
  ])
    if (!result.success)
      for (const i of result.error.issues)
        add(i.path.join(".") + " — " + i.message);
  const raw = JSON.stringify([d.doc.subject, d.doc.blocks]),
    used = new Set(Array.from(raw.matchAll(/{{(\w+)}}/g), (m) => m[1]!));
  for (const k of used)
    if (!Object.hasOwn(d.doc.variables, k))
      add("Define variable " + k + " in Preview data.");
  for (const [k, v] of Object.entries(d.doc.variables)) {
    if (!used.has(k)) add("Unused variable: " + k);
    if (v.required && !v.default && !v.example) add("Add an example for " + k);
  }
  const resolve = (s: string) =>
    s.replace(
      /{{(\w+)}}/g,
      (_, k) =>
        d.doc.variables[k]?.example ?? d.doc.variables[k]?.default ?? "",
    );
  for (const n of all(d)) {
    if (!("content" in n)) continue;
    const c = n.content,
      s = resolveStyle(n.style, p);
    if (c.type === "image") {
      if (!resolve(c.alt).trim()) add("Add image alternative text.", n.id);
      const key = d.images?.[n.id];
      if (key) {
        const file = assets.find((a) => a.id === key)?.file;
        add(
          file
            ? "Upload this image to an HTTPS host for email delivery."
            : "Missing local image. Replace it.",
          n.id,
        );
        if (file && file.size > 1024 * 1024)
          add("Image exceeds 1 MiB. Compress it.", n.id);
      } else if (!url.safeParse(resolve(c.url)).success)
        add("Supply an HTTPS image source.", n.id);
    }
    if (c.type === "button") {
      if (!resolve(c.text).trim()) add("Fill in the CTA label.", n.id);
      if (!url.safeParse(resolve(c.url)).success)
        add("Set a valid HTTPS button link.", n.id);
    }
    if (s?.fontSize && s.fontSize < 12)
      add("Small type may be hard to read.", n.id);
    if ("text" in c) {
      if (contrast(c.type, s, p).ratio < 4.5)
        add("Check low text contrast against the background.", n.id);
    }
  }
  return issues;
}
export function contrast(
  type: string,
  s: import("@arunraj.today/templora-core/design").Style,
  p: Palette,
) {
  const card = type === "otp" || type === "card";
  const fg = luminance(
    s?.color ??
      (type === "button"
        ? p.button.color
        : card || type === "header"
          ? p.colors.secondary
          : type === "footer"
            ? p.colors.muted
            : p.colors.text),
  );
  const bg = luminance(
    s?.background ??
      (type === "button"
        ? (p.button.background ?? p.colors.primary)
        : card
          ? p.colors.background
          : p.colors.surface),
  );
  return {
    ratio: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05),
    best: bg + 0.05 > Math.sqrt(0.0525) ? "#000000" : "#FFFFFF",
  };
}
