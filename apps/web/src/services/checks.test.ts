import { it, expect } from "vitest";
import { inspect } from "./checks";
import { presets, builtins } from "../lib/catalog";
it("reports malformed images, buttons, contrast and variable use", () => {
  const doc = structuredClone(builtins[0]!);
  doc.blocks = [
    { id: "img", content: { type: "image", alt: "", url: "" } },
    {
      id: "cta",
      content: { type: "button", text: "{{none}}", url: "http://bad" },
      style: { background: "#ffffff", color: "#ffffff" },
    },
  ];
  const result = JSON.stringify(
    inspect(
      { id: "demo", doc, created: 0, used: 0, updated: 0, revision: 1 },
      presets[0]!,
      [],
    ),
  );
  for (const warning of [
    "alternative text",
    "image source",
    "CTA label",
    "button link",
    "contrast",
    "Define variable",
    "Unused variable",
  ])
    expect(result).toContain(warning);
});
