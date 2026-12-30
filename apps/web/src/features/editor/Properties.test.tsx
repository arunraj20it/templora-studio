// @vitest-environment jsdom
import React from "react";
import { it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { load, insert, get } from "../../stores/editor";
import { builtins, presets } from "../../lib/catalog";
import { make } from "../components/library";
import { Properties } from "./Properties";
it("edits heading and button fields and resets an override", () => {
  load({
    id: "test",
    doc: builtins[0]!,
    created: 0,
    updated: 0,
    revision: 0,
    used: 0,
  });
  insert(make("Heading"));
  const panel = render(<Properties p={presets[0]!} themes={presets} />);
  fireEvent.change(panel.getByLabelText("Content"), {
    target: { value: "Updated heading" },
  });
  expect(get().draft!.doc.blocks.at(-1)).toMatchObject({
    content: { text: "Updated heading" },
  });
  insert(make("Button"));
  panel.rerender(<Properties p={presets[0]!} themes={presets} />);
  fireEvent.change(panel.getByLabelText("Button text"), {
    target: { value: "Launch" },
  });
  fireEvent.change(panel.getByLabelText("Radius"), { target: { value: "20" } });
  expect(get().draft!.doc.blocks.at(-1)).toMatchObject({
    content: { text: "Launch" },
    style: { radius: 20 },
  });
  fireEvent.click(panel.getByText("Reset to theme"));
  expect(get().draft!.doc.blocks.at(-1)?.style).toBeUndefined();
});
import { restyle } from "./looks";
import { designSchema, type Design } from "@arunraj.today/templora-core/design";
it("keeps every catalog design valid with the same leaf IDs and content across six looks", () => {
  const content = (doc: Design) =>
    doc.blocks
      .flatMap((b) => ("columns" in b ? b.columns.flat() : [b]))
      .map((n) => [n.id, n.content]);
  for (const original of builtins) {
    const before = content(original);
    for (let i = 0; i < 6; i++) {
      const doc = structuredClone(original);
      restyle(doc, i);
      expect(content(designSchema.parse(doc))).toEqual(before);
    }
  }
}, 30000);
