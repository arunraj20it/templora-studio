import { it, expect, beforeEach } from "vitest";
import {
  load,
  get,
  insert,
  remove,
  duplicate,
  move,
  find,
  history,
  edit,
} from "./editor";
import { builtins } from "../lib/catalog";
import { make } from "../features/components/library";
beforeEach(() =>
  load({
    id: "id",
    original: "otp-verification",
    doc: structuredClone(builtins[0]!),
    created: 1,
    updated: 1,
    used: 1,
    revision: 1,
  }),
);
it("opens OTP and inserts a selectable heading", () => {
  const n = make("Heading");
  insert(n);
  expect(get().selected).toBe(n.id);
  expect(find(get().draft!, n.id)).toEqual(n);
});
it("reorders, duplicates and deletes with undo and redo", () => {
  const n = make("Image");
  insert(n);
  move(n.id, -1);
  expect(get().draft!.doc.blocks.at(-2)).toEqual(n);
  duplicate(n.id);
  const id = get().selected;
  expect(id).not.toBe(n.id);
  remove(id);
  history();
  expect(find(get().draft!, id)).toBeTruthy();
  history(true);
  expect(find(get().draft!, id)).toBeUndefined();
});
it("groups typing", () => {
  insert(make("Heading"));
  for (const text of ["A", "AB"])
    edit((b) => {
      if ("content" in b) b.content = { type: "header", text };
    }, "text");
  expect(get().past).toHaveLength(2);
});
it("moves leaves across columns and rejects nested layouts", () => {
  const section = make("Two columns"),
    button = make("Button");
  insert(section);
  insert(button, "", section.id + ":0");
  insert(button, "", section.id + ":1", true);
  insert(make("Section"), "", section.id + ":0");
  const result = find(get().draft!, section.id)!;
  if (!("columns" in result)) throw Error();
  expect(result.columns.map((a) => a.length)).toEqual([1, 2]);
});
