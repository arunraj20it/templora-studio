import type { Composition } from "@arunraj.today/templora-templates";
import type { Design, Leaf, NodeBlock, Style } from "./design.js";

// Called once when upgrading a matching flat built-in. The result is ordinary editable v2 data.
export function compose(doc: Design, layout: Composition): Design {
  const leaves = doc.blocks.filter((n): n is Leaf => "content" in n);
  const brand = leaves[0]!,
    footer = leaves.at(-1)!;
  const headline = leaves.find((n) => n.content.type === "header")!;
  const rule = leaves.at(-2)!;
  const main = leaves
    .slice(1, -2)
    .filter((n) => n !== headline && n.content.type !== "divider");
  const details = main.find(
    (n) => n.content.type === "card" || n.content.type === "otp",
  );
  const actions = main.filter((n) => n.content.type === "button");
  const action = actions[0];
  const without = (...skip: (Leaf | undefined)[]) =>
    main.filter((n) => !skip.includes(n));
  const style = (n: Leaf, s: Style): Leaf => ({
    ...n,
    style: { ...n.style, ...s },
  });
  const center: Style = { align: "center" };
  const serif: Style = {
    fontFamily: "Georgia",
    weight: "400",
    lineHeight: 1.15,
  };
  const title = (s: Style) => style(headline, { lineHeight: 1.17, ...s });
  const mark = (s: Style = {}) =>
    style(brand, { fontSize: 17, weight: "700", ...s });
  const line = (border: number, width?: number) =>
    style(rule, { tone: "rule", border, ...(width ? { width } : {}) });
  const blocks: NodeBlock[] = [];
  const section = (columns: Leaf[][], s: Style = {}) => {
    const filled = columns.filter((c) => c.length);
    if (filled.length)
      blocks.push({
        id: "panel-" + blocks.length,
        columns: filled,
        style: { padding: 16, radius: 0, ...s },
      });
  };
  const group = (nodes: Leaf[], s: Style = {}) => section([nodes], s);
  const band = (tone: "accent" | "ink", nodes: Leaf[]) =>
    group(
      nodes.map((n) => style(n, { tone })),
      { tone, padding: 18 },
    );
  const signature = (align: Style["align"] = "left") =>
    style(footer, { align, fontSize: 13 });
  const fill = (nodes: Leaf[], align: Style["align"] = "left") =>
    nodes.map((n) => {
      if (n === details) {
        if (n.content.type === "otp")
          return style(n, {
            tone: "ink",
            align: "center",
            fontSize: 28,
            spacing: 3,
            padding: 16,
          });
        return style(n, { align, tone: "tint", fontSize: 16, padding: 17 });
      }
      if (n.content.type === "button")
        return style(
          n,
          n === action
            ? {
                align,
                radius: layout === "poster" || layout === "postcard" ? 40 : 6,
              }
            : { align, tone: "outline", fontSize: 13, padding: 8, border: 1 },
        );
      return style(n, { align, lineHeight: 1.6 });
    });
  let width = 600;
  switch (layout) {
    case "focus":
      width = 510;
      blocks.push(
        mark({ ...center, fontSize: 16, spacing: 1 }),
        title({ ...center, fontSize: 28 }),
        ...fill(main, "center"),
        style(rule, { width: 54, align: "center", border: 2, tone: "rule" }),
        signature("center"),
      );
      break;
    case "masthead":
      band("ink", [mark({ spacing: 1 }), title({ fontSize: 32 })]);
      group([...fill(main), rule, signature()]);
      break;
    case "ledger":
      width = 620;
      section([[mark()], [title({ align: "right", fontSize: 21 })]], {
        padding: 12,
      });
      group(
        [
          line(3),
          ...fill(without(details, ...actions)),
          ...(details
            ? [
                style(details, {
                  tone: "tint",
                  radius: 0,
                  padding: 22,
                  fontSize: 18,
                }),
              ]
            : []),
          ...fill(actions),
          signature(),
        ],
        { padding: 14 },
      );
      break;
    case "ticket":
      width = 560;
      group([mark({ ...center, tone: "highlight", spacing: 2 })], {
        tone: "highlight",
        padding: 10,
      });
      group([
        title({ ...center, fontSize: 30 }),
        ...fill(without(details, ...actions), "center"),
      ]);
      if (details)
        group(
          [
            style(details, {
              tone: "ink",
              align: "center",
              fontSize: 19,
              radius: 0,
              padding: 6,
            }),
          ],
          { tone: "ink", padding: 6 },
        );
      group([...fill(actions, "center"), signature("center")], { padding: 10 });
      break;
    case "editorial":
      width = 640;
      blocks.push(
        mark({ fontFamily: "Georgia", fontSize: 26 }),
        line(2),
        title({ ...serif, fontSize: 36 }),
        ...fill(main).map((n) =>
          n.content.type === "text"
            ? style(n, { fontFamily: "Georgia", fontSize: 17 })
            : n,
        ),
        signature(),
      );
      break;
    case "poster":
      width = 650;
      group(
        [
          mark({ ...center, tone: "highlight", spacing: 1 }),
          title({
            ...center,
            tone: "highlight",
            fontSize: 38,
            fontFamily: "Arial",
            weight: "700",
          }),
          ...(details
            ? [
                style(details, {
                  tone: "accent",
                  ...center,
                  radius: 30,
                  padding: 14,
                }),
              ]
            : []),
        ],
        { padding: 22, tone: "highlight" },
      );
      group([...fill(without(details), "center"), signature("center")], {
        padding: 16,
        margin: 5,
      });
      break;
    case "split": {
      width = 680;
      band("ink", [mark()]);
      const aside = details;
      section(
        [
          [title({ ...serif, fontSize: 29 }), ...(aside ? fill([aside]) : [])],
          fill(without(aside)),
        ],
        { padding: 10 },
      );
      group([rule, signature()], { padding: 8 });
      break;
    }
    case "dispatch":
      width = 550;
      blocks.push(
        mark({ align: "right", fontSize: 15 }),
        title({ tone: "accent", fontSize: 25, padding: 20, radius: 8 }),
        ...fill(main),
        line(2, 72),
        signature(),
      );
      break;
    case "outline":
      width = 570;
      group(
        [
          mark({ fontSize: 15 }),
          line(4, 52),
          title({ fontSize: 27 }),
          ...fill(main).map((n) =>
            n.content.type === "button"
              ? style(n, { tone: "outline", border: 2, radius: 0 })
              : n,
          ),
          signature(),
        ],
        { tone: "outline", border: 2, radius: 4 },
      );
      break;
    case "night":
      width = 580;
      group(
        [
          mark({ ...center, tone: "ink", spacing: 2 }),
          title({ ...center, tone: "ink", fontSize: 31 }),
          ...fill(main, "center").map((n) =>
            n.id === details?.id
              ? style(n, { tone: "highlight", radius: 12 })
              : n.content.type === "button"
                ? style(n, { tone: "tint", radius: 30 })
                : style(n, { tone: "ink" }),
          ),
          style(footer, { ...center, tone: "ink", fontSize: 13 }),
        ],
        { tone: "ink", padding: 18, radius: 18 },
      );
      break;
    case "ribbon":
      width = 630;
      section(
        [
          [mark({ tone: "accent" })],
          [title({ tone: "accent", align: "right", fontSize: 22 })],
        ],
        { tone: "accent", padding: 14 },
      );
      group([...fill(main), line(1), signature("right")], { padding: 16 });
      break;
    case "postcard":
      width = 590;
      group(
        [
          mark({ ...center, fontFamily: "Georgia", fontSize: 22 }),
          style(rule, { tone: "rule", width: 38, border: 3, align: "center" }),
          title({ ...serif, ...center, fontSize: 34 }),
          ...fill(main, "center"),
          signature("center"),
        ],
        { radius: 28, padding: 20 },
      );
      break;
    case "brief":
      width = 650;
      blocks.push(mark({ fontSize: 15 }), title({ fontSize: 28 }), line(1));
      if (details && action)
        section([fill([details]), fill([action], "center")], { padding: 6 });
      group(
        [
          ...fill(details && action ? without(details, action) : main),
          signature(),
        ],
        { padding: 12 },
      );
      break;
  }
  return { ...doc, width, blocks };
}
