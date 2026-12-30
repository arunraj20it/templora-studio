import { it, expect } from "vitest";
import { templates, artDirection } from "@arunraj.today/templora-templates";
import { themes } from "@arunraj.today/templora-themes";
import {
  upgradeTemplate,
  upgradeTheme,
  resolveStyle,
} from "@arunraj.today/templora-core/design";
import { inspect } from "../apps/web/src/services/checks";

it("keeps a distinct layout and theme pair for every design", () => {
  const pairs = new Set<string>();
  for (const t of templates) {
    const [layout, theme] = artDirection[t.id]!;
    expect(theme).toBe(t.theme);
    pairs.add(layout + ":" + theme);
    const p = upgradeTheme(themes.find((v) => v.id === theme));
    const doc = upgradeTemplate(t);
    expect(doc.width).toBeDefined();
    const nodes = doc.blocks.flatMap((b) =>
      "columns" in b ? b.columns.flat() : [b],
    );
    expect(nodes.filter((n) => n.content.type === "header")).toHaveLength(1);
    const content = (blocks: { type: string }[]) =>
      blocks
        .filter((b) => b.type !== "divider")
        .map((b) => JSON.stringify(b))
        .sort();
    expect(content(nodes.map((n) => n.content)), t.id).toEqual(
      content(t.blocks),
    );
    const issues = inspect(
      { doc, id: t.id, updated: 0, created: 0, revision: 1, used: 0 },
      p,
      [],
    );
    expect(
      issues.filter((i) => i.message.includes("contrast")),
      t.id,
    ).toEqual([]);
  }
  expect(pairs.size).toBe(templates.length);
});
it("respects manual style overrides and custom v1 content", () => {
  const t = templates[0]!;
  const custom = upgradeTemplate({
    ...t,
    blocks: [{ type: "text", text: "Custom notice" }],
  });
  expect(custom.blocks).toEqual([
    { id: "block-0", content: { type: "text", text: "Custom notice" } },
  ]);
  const theme = upgradeTheme(themes[1]);
  expect(
    resolveStyle({ tone: "accent", color: "#efefef" }, theme),
  ).toMatchObject({ color: "#efefef", background: theme.colors.primary });
});
