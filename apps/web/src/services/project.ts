import { z } from "zod";
import {
  upgradeTemplate,
  upgradeTheme,
  type Palette,
  type Design,
} from "@arunraj.today/templora-core/design";
import { id } from "@arunraj.today/templora-core/schema";
import { presets, uid, type Draft } from "../lib/catalog";
import { db } from "./db";
import { download } from "./files";
const limit = 16 * 1024 * 1024;
const asset = z.strictObject({
  block: id,
  name: z.string().max(250),
  type: z.enum(["image/png", "image/jpeg", "image/webp"]),
  bytes: z
    .string()
    .max(7_000_000)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/),
});
const envelope = z.strictObject({
  format: z.literal("templora-project"),
  version: z.literal(1),
  template: z.unknown(),
  theme: z.unknown(),
  images: z.array(asset).max(80).default([]),
  category: z.string().max(80).optional(),
  favorite: z.boolean().optional(),
});
type Project = z.infer<typeof envelope>;
const local = (key: string) => "https://local.invalid/" + key;
function images(doc: Design) {
  return doc.blocks
    .flatMap((b) => ("columns" in b ? b.columns.flat() : [b]))
    .filter((n) => n.content.type === "image");
}
export function parseProject(input: unknown) {
  if ((input as Project)?.version !== 1)
    throw Error("Unsupported project version. Expected project version 1.");
  const project = envelope.parse(input);
  for (const value of [project.template, project.theme])
    if (JSON.stringify(value ?? null).length > 262144)
      throw Error("Project document is too large.");
  const doc = upgradeTemplate(project.template),
    theme = upgradeTheme(project.theme);
  if (doc.theme !== theme.id)
    throw Error("Project theme ID does not match the template.");
  const assets = images(doc).filter(
    (b) => "url" in b.content && b.content.url === local(b.id),
  );
  if (
    assets.length !== project.images.length ||
    assets.some((b) => !project.images.some((a) => a.block === b.id))
  )
    throw Error("Project has missing or invalid local image references.");
  return { ...project, doc, theme };
}
export function serialize(data: unknown) {
  const body = JSON.stringify(data);
  if (new Blob([body]).size > limit)
    throw Error(
      "File exceeds 16 MiB. Use hosted images or smaller collections.",
    );
  return body;
}
export async function project(d: Draft, p: Palette) {
  const doc = structuredClone(d.doc),
    items: Project["images"] = [];
  let bytes = 0;
  for (const b of images(doc)) {
    const key = d.images?.[b.id];
    if (!key || b.content.type !== "image") continue;
    const a = await db.assets.get(key);
    if (!a?.file)
      throw Error("Local image missing. Replace it before exporting.");
    if ((bytes += a.file.size) > 11 * 1024 * 1024)
      throw Error("Use fewer or smaller images.");
    const raw = new Uint8Array(await a.file.arrayBuffer());
    let data = "";
    for (let i = 0; i < raw.length; i += 8192)
      data += String.fromCharCode(...raw.subarray(i, i + 8192));
    items.push(
      asset.parse({
        block: b.id,
        name: a.name,
        type: a.file.type,
        bytes: btoa(data),
      }),
    );
    b.content.url = local(b.id);
  }
  const value = {
    format: "templora-project",
    version: 1,
    template: doc,
    theme: p,
    images: items,
    category: d.customCategory,
    favorite: d.favorite,
  };
  parseProject(value);
  return value;
}
async function prepare(input: unknown) {
  const { doc, theme, images: items, category, favorite } = parseProject(input);
  const attachments = [];
  const mapping: Record<string, string> = {};
  for (const a of items) {
    const node = images(doc).find((n) => n.id === a.block)!;
    if (node.content.type !== "image") throw Error("Invalid image block");
    const raw = Uint8Array.from(atob(a.bytes), (c) => c.charCodeAt(0));
    if (
      raw.length > 5 * 1024 * 1024 ||
      !{
        "image/png": raw[0] === 137 && raw[1] === 80,
        "image/jpeg": raw[0] === 255 && raw[1] === 216,
        "image/webp": String.fromCharCode(...raw.slice(8, 12)) === "WEBP",
      }[a.type]
    )
      throw Error("Image format or size is invalid.");
    const file = new Blob([raw], { type: a.type });
    const bitmap = await createImageBitmap(file);
    bitmap.close();
    const id = uid();
    mapping[node.id] = id;
    node.content.url = "";
    attachments.push({ id, file, alt: node.content.alt, name: a.name });
  }
  return { doc, theme, category, favorite, mapping, attachments };
}
export async function importProjects(inputs: unknown[], collection?: string) {
  const parsed: Awaited<ReturnType<typeof prepare>>[] = [];
  for (const value of inputs) parsed.push(await prepare(value));
  return db.transaction("rw", db.drafts, db.themes, db.assets, async () => {
    const ids: string[] = [],
      themes = [...presets, ...(await db.themes.toArray())];
    for (const {
      doc,
      theme,
      mapping,
      attachments,
      category,
      favorite,
    } of parsed) {
      const existing = themes.find(
        (t) =>
          JSON.stringify({ ...t, id: "" }) ===
          JSON.stringify({ ...theme, id: "" }),
      );
      if (existing) doc.theme = existing.id;
      else {
        if (themes.some((t) => t.id === theme.id)) theme.id = uid();
        doc.theme = theme.id;
        await db.themes.add(theme);
        themes.push(theme);
      }
      const id = uid(),
        now = Date.now();
      doc.id = id;
      await db.assets.bulkAdd(attachments);
      await db.drafts.add({
        id,
        doc,
        created: now,
        updated: now,
        used: now,
        revision: 1,
        images: mapping,
        customCategory: category,
        favorite,
        collection,
      });
      ids.push(id);
    }
    return ids;
  });
}
export async function importPortable(file: File) {
  if (
    !file.name.toLowerCase().endsWith(".json") ||
    !["application/json", "text/json", ""].includes(file.type)
  )
    throw Error("Choose a JSON file.");
  if (file.size > limit) throw Error("Project exceeds 16 MiB.");
  const value = JSON.parse(await file.text());
  if (value?.format === "templora-project")
    return "/edit/" + (await importProjects([value]))[0];
  if (value?.format === "templora-collection") {
    const group = z
      .strictObject({
        format: z.literal("templora-collection"),
        version: z.literal(1),
        name: z.string().trim().min(1).max(80),
        projects: z.array(z.unknown()).min(1).max(100),
      })
      .parse(value);
    await importProjects(group.projects, group.name);
    return "/mine";
  }
  if (value?.format) throw Error("Unknown project format.");
}
export async function exportCollection(name: string, drafts: Draft[]) {
  if (!drafts.length || drafts.length > 100)
    throw Error("Select between 1 and 100 projects.");
  const themes = [...presets, ...(await db.themes.toArray())],
    projects = [];
  let size = 0;
  for (const d of drafts) {
    const p = themes.find((v) => v.id === d.doc.theme);
    if (!p) throw Error("Missing theme for " + d.doc.name);
    const item = await project(d, p);
    if ((size += serialize(item).length) > limit)
      throw Error("Collection too large.");
    projects.push(item);
  }
  download(
    "collection.templora.json",
    serialize({ format: "templora-collection", version: 1, name, projects }),
    "application/json",
  );
}
