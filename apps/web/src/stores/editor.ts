import { create } from "zustand";
import type { Draft } from "../lib/catalog";
import type { NodeBlock, Leaf } from "@arunraj.today/templora-core/design";
import { uid } from "../lib/catalog";
export function all(d: Draft): NodeBlock[] {
  return d.doc.blocks.flatMap((b) =>
    "columns" in b ? [b, ...b.columns.flat()] : [b],
  );
}
export function find(d: Draft, id: string) {
  return all(d).find((b) => b.id === id);
}
export function parent(d: Draft, id: string): NodeBlock[] {
  for (const b of d.doc.blocks)
    if ("columns" in b)
      for (const c of b.columns) if (c.some((l) => l.id === id)) return c;
  return d.doc.blocks;
}
export function clone(b: NodeBlock) {
  const n = structuredClone(b);
  n.id = uid();
  if ("columns" in n) n.columns.flat().forEach((l) => (l.id = uid()));
  return n;
}
type State = {
  draft?: Draft;
  selected: string;
  mode: string;
  status: string;
  past: Draft[];
  future: Draft[];
  group: string;
  time: number;
};
export const useEditor = create<State>(() => ({
  selected: "",
  mode: "Edit",
  status: "Saved",
  past: [],
  future: [],
  group: "",
  time: 0,
}));
export const set = useEditor.setState,
  get = useEditor.getState;
export function load(draft: Draft) {
  set({
    draft,
    selected: "",
    mode: "Edit",
    status: "Saved",
    past: [],
    future: [],
    group: "",
    time: 0,
  });
}
export function change(fn: (d: Draft) => void, group = "") {
  const s = get(),
    old = s.draft!;
  const draft = structuredClone(old);
  fn(draft);
  if (JSON.stringify(old) === JSON.stringify(draft)) return;
  if (JSON.stringify(old.doc.variables) === JSON.stringify(draft.doc.variables))
    draft.doc.variables = old.doc.variables;
  const previous = new Map(old.doc.blocks.map((b) => [b.id, b]));
  draft.doc.blocks = draft.doc.blocks.map((b) => {
    const prev = previous.get(b.id);
    return prev && JSON.stringify(prev) === JSON.stringify(b) ? prev : b;
  });
  const time = Date.now();
  set({
    draft,
    status: "Unsaved",
    past:
      group && group === s.group && time - s.time < 850
        ? s.past
        : [...s.past.slice(-49), old],
    future: [],
    group,
    time,
  });
}
export function history(redo = false) {
  const { draft, past, future } = get(),
    from = redo ? future : past;
  if (!draft || !from.length) return;
  set({
    draft: { ...from.at(-1)!, revision: draft.revision },
    past: redo ? [...past, draft] : past.slice(0, -1),
    future: redo ? future.slice(0, -1) : [...future, draft],
    status: "Unsaved",
    group: "",
    selected: "",
  });
}
export function edit(fn: (b: NodeBlock) => void, key = "") {
  const id = get().selected;
  change((d) => fn(find(d, id)!), key ? id + key : "");
}
export function remove(id: string) {
  change((d) => {
    const a = parent(d, id),
      index = a.findIndex((v) => v.id === id);
    if (index < 0) return;
    const [n] = a.splice(index, 1);
    for (const item of n && "columns" in n ? [n, ...n.columns.flat()] : [n])
      if (item) {
        delete d.links?.[item.id];
        delete d.images?.[item.id];
      }
  });
  set({ selected: "" });
}
export function move(id: string, delta: number) {
  change((d) => {
    const a = parent(d, id),
      i = a.findIndex((v) => v.id === id);
    if (i + delta >= 0 && i + delta < a.length)
      a.splice(i + delta, 0, ...a.splice(i, 1));
  });
}
export function insert(
  b: NodeBlock,
  before = "",
  column = "",
  moving = false,
  link?: string,
) {
  change((d) => {
    if (before === b.id) return;
    let a = d.doc.blocks;
    if (column) {
      const [pid, i] = column.split(":");
      const target = find(d, pid!);
      if (!target || !("columns" in target) || "columns" in b) return;
      a = target.columns[Number(i)]!;
    }
    if (moving) {
      const src = parent(d, b.id);
      src.splice(
        src.findIndex((v) => v.id === b.id),
        1,
      );
    }
    if (link) (d.links ??= {})[b.id] = link;
    const index = a.findIndex((v) => v.id === before);
    a.splice(index < 0 ? a.length : index, 0, structuredClone(b));
    for (const [, key] of JSON.stringify(b).matchAll(
      /\{\{([a-zA-Z]\w*)\}\}/g,
    )) {
      if (!Object.hasOwn(d.doc.variables, key!))
        d.doc.variables[key!] = {
          required: true,
          example:
            key === "otp"
              ? "482913"
              : key?.endsWith("Url")
                ? "https://example.com"
                : key,
        };
    }
  });
  set({ selected: b.id, mode: "Edit" });
}
export function duplicate(id: string) {
  const next = clone(find(get().draft!, id)!);
  change((d) => {
    const a = parent(d, id);
    a.splice(a.findIndex((b) => b.id === id) + 1, 0, next);
    if (d.images?.[id]) d.images[next.id] = d.images[id]!;
    const source = find(d, id)!;
    if ("columns" in source && "columns" in next) {
      const copies = next.columns.flat();
      source.columns.flat().forEach((node, i) => {
        if (d.images?.[node.id]) d.images[copies[i]!.id] = d.images[node.id]!;
      });
    }
  });
  set({ selected: next.id });
}
export type { Leaf };
