import type { NodeBlock } from "@arunraj.today/templora-core/design";

// Only handle complete alignment commands. Mixed requests stay with the model.
export function alignmentPatch(
  prompt: string,
  nodes: NodeBlock[],
  selection?: NodeBlock,
) {
  const commands = prompt
    .toLowerCase()
    .trim()
    .replace(/[.!]$/, "")
    .split(/\s*(?:,|\band\b)\s*/);
  const targets = !selection
    ? nodes
    : "columns" in selection
      ? selection.columns.flat()
      : [selection];
  const updates = new Map<string, string>();
  for (const command of commands) {
    const text = command
      .replace(/^please /, "")
      .replace(/\b(the|this|selected|all|to)\s+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const prefix =
      /^(?:align |move )?(left|center|centre|right)(?:[- ]align)?(?: (block|text|body|headings?|buttons?|titles?|everything|images?|otp|cta))?$/.exec(
        text,
      );
    const suffix =
      /^(?:align |move )?(block|text|body|headings?|buttons?|titles?|everything|images?|otp|cta) (?:align )?(left|center|centre|right)$/.exec(
        text,
      );
    if (!prefix && !suffix) return;
    const kind = (prefix?.[2] ?? suffix?.[1])?.replace(/s$/, "");
    const direction = prefix?.[1] ?? suffix![2]!;
    const type =
      kind === "title" || kind === "heading"
        ? "header"
        : kind === "body"
          ? "text"
          : kind === "cta"
            ? "button"
            : kind;
    let found = false;
    for (const n of targets) {
      if (!("content" in n) || ["divider", "spacer"].includes(n.content.type))
        continue;
      if (
        type &&
        type !== "block" &&
        type !== "everything" &&
        type !== n.content.type &&
        !(type === "text" && selection === n && "text" in n.content)
      )
        continue;
      updates.set(n.id, direction === "centre" ? "center" : direction);
      found = true;
    }
    if (!found) return { updates: [] };
  }
  return {
    updates: Array.from(updates, ([id, align]) => ({ id, style: { align } })),
  };
}
