import {
  upgradeTemplate,
  upgradeTheme,
  designSchema,
  paletteSchema,
  type Design,
  type Palette,
} from "@arunraj.today/templora-core/design";
import { desktop, saveNative } from "./desktop";
import { templates } from "@arunraj.today/templora-templates";
import { templateSchema, themeSchema } from "@arunraj.today/templora-core/schema";
export async function readJson(file: File, theme = false) {
  if (
    !file.name.toLowerCase().endsWith(".json") ||
    !["application/json", "text/json", ""].includes(file.type)
  )
    throw Error("Choose a JSON file.");
  if (file.size > 262144) throw Error("Files must be 256 KiB or smaller.");
  const value = JSON.parse(await file.text());
  if (![1, 2].includes(value?.version))
    throw Error("Unsupported schema version. Choose version 1 or 2.");
  return theme ? upgradeTheme(value) : upgradeTemplate(value);
}
export function legacy(doc: Design) {
  const source = templates.find((t) => t.id === doc.id);
  if (source && JSON.stringify(upgradeTemplate(source)) === JSON.stringify(doc))
    return structuredClone(source);
  if (
    doc.width ||
    doc.blocks.some(
      (n) => "columns" in n || n.style || n.links || n.href || n.expiry,
    ) ||
    Object.values(doc.variables).some((v) => v.label)
  )
    throw Error("This design uses v2 features. Export the full JSON instead.");
  return templateSchema.parse({
    ...doc,
    version: 1,
    blocks: doc.blocks.map((b) => ("content" in b ? b.content : null)),
  });
}
export function download(name: string, value: string, mime: string) {
  if (desktop) {
    void saveNative(name, value).catch((e) => alert(String(e)));
    return;
  }
  const href = URL.createObjectURL(new Blob([value], { type: mime })),
    a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
export function json(value: Design | Palette, asV1 = false) {
  const parsed =
    "blocks" in value
      ? asV1
        ? legacy(value)
        : designSchema.parse(value)
      : asV1
        ? themeSchema.parse(value)
        : paletteSchema.parse(value);
  const text = JSON.stringify(parsed, null, 2);
  if (new Blob([text]).size > 262144)
    throw Error("This document exceeds the 256 KiB SDK limit.");
  download(parsed.id + ".json", text, "application/json");
}
