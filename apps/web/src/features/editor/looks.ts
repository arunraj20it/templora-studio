import type { Design, NodeBlock, Style } from "@arunraj.today/templora-core/design";
import { uid } from "../../lib/catalog";
export const looks = [
  {
    name: "Gazette",
    width: 680,
    accent: "#842338",
    paper: "#FFF8EA",
    ink: "#30201C",
    font: "Georgia",
    align: "left",
    radius: 0,
  },
  {
    name: "Spotlight",
    width: 520,
    accent: "#5936BE",
    paper: "#ECE8FF",
    ink: "#211845",
    font: "Verdana",
    align: "center",
    radius: 24,
  },
  {
    name: "Ledger",
    width: 700,
    accent: "#00675B",
    paper: "#DDF6EB",
    ink: "#0B3033",
    font: "Tahoma",
    align: "left",
    radius: 4,
  },
  {
    name: "Midnight",
    width: 600,
    accent: "#BDF56C",
    paper: "#202632",
    ink: "#FCFAEF",
    font: "Arial",
    align: "center",
    radius: 12,
  },
  {
    name: "Postcard",
    width: 480,
    accent: "#A32018",
    paper: "#FFDB58",
    ink: "#42160F",
    font: "Georgia",
    align: "center",
    radius: 16,
  },
  {
    name: "Blueprint",
    width: 740,
    accent: "#1247AB",
    paper: "#E5F1FF",
    ink: "#112955",
    font: "Arial",
    align: "left",
    radius: 0,
  },
] as const;
export function restyle(doc: Design, index: number) {
  const look = looks[index]!;
  const { accent, paper, ink, font, align, radius, width } = look;
  const dark = index === 3;
  const paint = (node: NodeBlock, i: number) => {
    const s: Style = {
      fontFamily: font,
      align,
      background: paper,
      color: ink,
      padding: 14,
      radius,
      margin: 0,
    };
    if ("columns" in node) {
      node.style = { background: paper, padding: 8 };
      node.columns.flat().forEach(paint);
      return;
    }
    const type = node.content.type;
    if (type === "spacer") return;
    if (type === "image") {
      node.style = { ...node.style, align, radius };
      return;
    }
    if (type === "header")
      Object.assign(s, {
        fontSize: [38, 32, 26, 34, 30, 36][index],
        weight: "700",
        lineHeight: 1.2,
        padding: 22,
      });
    if (
      type === "button" ||
      type === "otp" ||
      (type === "brand" && index === 4)
    )
      Object.assign(s, {
        background: accent,
        color: dark ? paper : "#FFFFFF",
        padding: 18,
        weight: "700",
        margin: 12,
      });
    if (type === "card" || (index === 5 && type === "text"))
      Object.assign(s, { border: 2, borderColor: accent, margin: 8 });
    if (type === "divider")
      Object.assign(s, { color: accent, border: index === 0 ? 3 : 1 });
    if (type === "text" && index === 2 && i % 2 === 0) s.background = "#F1FAF6";
    if (type === "footer" || type === "signature")
      Object.assign(s, { fontSize: 13, align: "center" });
    if (index === 0 && type === "header")
      Object.assign(s, {
        color: accent,
        border: 1,
        borderColor: accent,
        margin: 12,
      });
    if (index === 1 && type === "header")
      Object.assign(s, {
        color: "#FFFFFF",
        background: accent,
        margin: 14,
        padding: 28,
      });
    if (index === 3 && type === "header") s.color = accent;
    if (index === 4 && type === "text")
      Object.assign(s, { background: "#FFF8D9", align: "left", margin: 10 });
    if (node.style?.level) s.level = node.style.level;
    node.style = s;
  };
  doc.width = width;
  doc.blocks.forEach(paint);
  // Pair adjacent copy panels without flattening existing user sections.
  if (index === 2 || index === 5) {
    let count = doc.blocks.reduce(
      (n, b) => n + 1 + ("columns" in b ? b.columns.flat().length : 0),
      0,
    );
    for (let i = 0; i < doc.blocks.length - 1 && count < 80; i++) {
      const a = doc.blocks[i]!,
        b = doc.blocks[i + 1]!;
      if (
        "content" in a &&
        "content" in b &&
        (index === 5
          ? ["header", "image", "brand"]
          : ["card", "text", "image"]
        ).includes(a.content.type) &&
        (index === 5 ? ["header", "text", "card"] : ["card", "text"]).includes(
          b.content.type,
        )
      ) {
        doc.blocks.splice(i, 2, {
          id: uid(),
          columns: [[a], [b]],
          style: { background: paper, padding: 8 },
        });
        count++;
      }
    }
  }
}
