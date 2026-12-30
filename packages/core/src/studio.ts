import { open, realpath } from "node:fs/promises";
import { dirname, join } from "node:path";
import { templates } from "@arunraj.today/templora-templates";
import { themes } from "@arunraj.today/templora-themes";
import { id, themeSchema, type Data } from "./schema.js";
import { upgradeTemplate, upgradeTheme } from "./design.js";
import { compile } from "./render.js";

const themesById = new Map(themes.map((t) => [t.id, themeSchema.parse(t)]));
const catalog = new Map(templates.map((t) => [t.id, upgradeTemplate(t)]));
const palette = new Map(themes.map((t) => [t.id, upgradeTheme(t)]));
async function lookup<T>(
  key: string,
  dir: string | undefined,
  defaults: Map<string, T>,
  schema: { parse(input: unknown): T },
): Promise<T> {
  id.parse(key);
  if (dir) {
    const root = await realpath(dir);
    let path: string | undefined;
    try {
      path = await realpath(join(root, key + ".json"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    if (path) {
      if (dirname(path) !== root)
        throw new Error("Path outside configured directory");
      const file = await open(path, "r");
      try {
        const stat = await file.stat();
        if (!stat.isFile() || stat.size > 262144)
          throw new Error("Expected JSON file up to 256 KiB");
        const value: unknown = JSON.parse(await file.readFile("utf8"));
        if (
          !value ||
          typeof value !== "object" ||
          !("id" in value) ||
          value.id !== key
        )
          throw new Error("File ID mismatch: " + key);
        return schema.parse(value);
      } finally {
        await file.close();
      }
    }
  }
  const found = defaults.get(key);
  if (!found) throw new Error("Unknown template or theme: " + key);
  return found;
}
export interface StudioOptions {
  templatesDir?: string;
  themesDir?: string;
}
export class Templora {
  constructor(private readonly options: StudioOptions = {}) {}
  async render(
    templateId: string,
    data: Data = {},
    options: { theme?: string } = {},
  ) {
    const template = await lookup(
      templateId,
      this.options.templatesDir,
      catalog,
      { parse: upgradeTemplate },
    );
    const theme = await lookup(
      options.theme ?? template.theme,
      this.options.themesDir,
      palette,
      { parse: upgradeTheme },
    );
    return compile(template, theme, data);
  }
  async designTheme(themeId: string) {
    return structuredClone(
      await lookup(themeId, this.options.themesDir, palette, {
        parse: upgradeTheme,
      }),
    );
  }
  async theme(themeId: string) {
    return structuredClone(
      await lookup(themeId, this.options.themesDir, themesById, themeSchema),
    );
  }
}
