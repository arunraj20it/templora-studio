import Dexie, { type Table } from "dexie";
import { uid, type Draft, type Palette } from "../lib/catalog";
import type { Design as Template } from "@arunraj.today/templora-core/design";
class StudioDB extends Dexie {
  versions!: Table<
    { key: string; owner: string; snapshot: Draft; theme?: Palette },
    string
  >;
  drafts!: Table<Draft, string>;
  themes!: Table<Palette, string>;
  components!: Table<
    {
      id: string;
      name: string;
      block: import("@arunraj.today/templora-core/design").NodeBlock;
    },
    string
  >;
  assets!: Table<
    { id: string; name: string; alt: string; file?: Blob; url?: string },
    string
  >;
  prefs!: Table<{ key: string; value: string }, string>;
  constructor() {
    super("templora-studio");
    this.version(2).stores({ versions: "key,owner" });
    this.version(1).stores({
      drafts: "id,updated,used",
      themes: "id",
      components: "id",
      assets: "id",
      prefs: "key",
    });
  }
}
export const db = new StudioDB();
export async function copy(
  source: Template,
  original?: string,
  name = source.name,
  prior?: Draft,
) {
  const id = uid(),
    now = Date.now();
  await db.drafts.add({
    id,
    doc: { ...structuredClone(source), id, name },
    original,
    images: prior?.images,
    created: now,
    updated: now,
    used: now,
    revision: 1,
  });
  return "/edit/" + id;
}
