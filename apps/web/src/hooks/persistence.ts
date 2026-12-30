import { useEffect } from "react";
import { db } from "../services/db";
import { get, set, load, history, remove } from "../stores/editor";
import type { Draft } from "../lib/catalog";
const key = (id: string) => "templora:pending:" + id;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue = Promise.resolve();
export async function save() {
  clearTimeout(timer);
  const { draft, status } = get();
  if (!draft || status === "Saved") return true;
  set({ status: "Saving…" });
  const task = queue.then(() =>
    db.transaction("rw", db.drafts, db.versions, db.themes, async () => {
      const previous = await db.drafts.get(draft.id);
      if (!previous) throw Error("Template was deleted");
      if (
        previous.revision > draft.revision &&
        previous.updated !== lastWrites.get(draft.id)
      )
        throw Error(
          "A newer version exists in another tab. Export your edits before refreshing.",
        );
      const next = {
        ...draft,
        updated: Date.now(),
        revision: previous.revision + 1,
        used: Date.now(),
      };
      await archive(previous);
      await db.drafts.put(next);
      return next;
    }),
  );
  queue = task.then(
    () => {},
    () => {},
  );
  try {
    const saved = await task;
    lastWrites.set(saved.id, saved.updated);
    if (get().draft === draft) {
      set({ draft: saved, status: "Saved" });
      sessionStorage.removeItem(key(draft.id));
    }
    return true;
  } catch (e) {
    if (get().draft === draft) set({ status: "Save failed" });
    console.error(e);
    return false;
  }
}
export async function archive(previous: Draft) {
  const owner = previous.id;
  const theme = await db.themes.get(previous.doc.theme);
  await db.versions.put({
    key: owner + ":" + String(previous.revision).padStart(12, "0"),
    owner,
    snapshot: previous,
    theme,
  });
  const keys = await db.versions.where("owner").equals(owner).primaryKeys();
  if (keys.length > 20) await db.versions.bulkDelete(keys.slice(0, -20));
}
const lastWrites = new Map<string, number>();
export function usePersistence(id: string, err: (v: string) => void) {
  useEffect(() => {
    let active = true;
    db.drafts
      .get(id)
      .then(async (stored) => {
        if (!active) return;
        if (!stored) return err("Template not found");
        const pending = sessionStorage.getItem(key(id));
        const recovery: Draft | undefined = pending
          ? JSON.parse(pending)
          : undefined;
        load(
          recovery && recovery.revision >= stored.revision ? recovery : stored,
        );
        if (recovery && recovery.revision >= stored.revision)
          set({ status: "Unsaved" });
        await db.drafts.update(id, { used: Date.now() });
      })
      .catch((e) => err(String(e)));
    function journal() {
      const { draft, status } = get();
      if (draft?.id === id && status !== "Saved") {
        try {
          sessionStorage.setItem(key(id), JSON.stringify(draft));
        } catch {
          void save();
        }
      }
    }
    const unsubscribe = useEditorSubscribe();
    function useEditorSubscribe() {
      return useEditor.subscribe((v, prev) => {
        if (
          v.draft?.id !== id ||
          v.status !== "Unsaved" ||
          (v.draft === prev.draft && prev.status === v.status)
        )
          return;
        clearTimeout(timer);
        timer = setTimeout(save, 450);
      });
    }
    function onKey(e: KeyboardEvent) {
      const s = get();
      if (
        !s.draft ||
        s.draft.id !== id ||
        (e.target as HTMLElement)?.closest?.(
          "input,textarea,select,[contenteditable],dialog",
        )
      )
        return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "s") {
          e.preventDefault();
          void save();
        }
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          history(e.shiftKey);
        }
      } else if (e.key === "Delete" && s.selected && s.mode === "Edit")
        remove(s.selected);
    }
    function hide() {
      journal();
      void save();
    }
    function before(e: BeforeUnloadEvent) {
      journal();
      if (get().status === "Save failed") e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", before);
    window.addEventListener("pagehide", hide);
    return () => {
      active = false;
      unsubscribe();
      clearTimeout(timer);
      hide();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", before);
      window.removeEventListener("pagehide", hide);
    };
  }, [id, err]);
}
import { useEditor } from "../stores/editor";
