import { it, expect } from "vitest";
import { builtins, presets, type Draft } from "../../lib/catalog";
import { propagate } from "./Saved";
import { fork } from "../themes/Themes";
import { paletteSchema } from "@arunraj.today/templora-core/design";
import { make } from "./library";
it("isolates cloned themes", () => {
  const p = fork(presets[0]!);
  p.colors.primary = "#336633";
  expect(paletteSchema.parse(p).colors.primary).not.toBe(
    presets[0]!.colors.primary,
  );
});
it("propagates to linked copies only", () => {
  const d: Draft = {
    id: "test",
    doc: structuredClone(builtins[0]!),
    created: 1,
    updated: 1,
    used: 1,
    revision: 1,
    links: { "block-1": "a", "block-2": "b" },
  };
  propagate(d, "a", make("Button"));
  expect(d.doc.blocks[1]).toMatchObject({
    id: "block-1",
    content: { type: "button" },
  });
  expect(d.doc.blocks[2]).toEqual(builtins[0]!.blocks[2]);
});
