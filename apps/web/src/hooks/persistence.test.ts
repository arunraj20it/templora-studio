import { it, expect, vi } from "vitest";
import { get, change, load } from "../stores/editor";
import { builtins } from "../lib/catalog";
import { save } from "./persistence";
import { db } from "../services/db";
it("keeps a recoverable document and reports failed IndexedDB writes", async () => {
  load({
    id: "case",
    doc: builtins[0]!,
    created: 0,
    updated: 0,
    used: 0,
    revision: 1,
  });
  change((d) => {
    d.doc.name = "Still here";
  });
  const spy = vi
    .spyOn(db, "transaction")
    .mockRejectedValueOnce(new Error("Quota exceeded"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const action = save();
  expect(get().status).toBe("Saving…");
  expect(await action).toBe(false);
  expect(get().status).toBe("Save failed");
  expect(get().draft!.doc.name).toBe("Still here");
  spy.mockRestore();
  log.mockRestore();
});
