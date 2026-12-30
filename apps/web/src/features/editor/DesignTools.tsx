import { contrast } from "../../services/checks";
import { useState } from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Copy,
  ClipboardPaste,
  Paintbrush,
} from "lucide-react";
import {
  resolveStyle,
  type NodeBlock,
  type Palette,
  type Style,
} from "@arunraj.today/templora-core/design";
import { B } from "../../components/ui";
import { change, all, edit } from "../../stores/editor";
import { looks, restyle } from "./looks";

export function Looks() {
  return (
    <details className="lookPanel">
      <summary>
        <Paintbrush /> Design variations
      </summary>
      <small>
        Replaces block styling and width. Ledger and Blueprint pair adjacent
        panels. Undo to restore.
      </small>
      <div className="pair">
        {looks.map((l, i) => (
          <button
            key={l.name}
            onClick={() => change((d) => restyle(d.doc, i))}
            style={{
              background: l.paper,
              color: l.ink,
              fontFamily: l.font,
              textAlign: l.align,
              borderRadius: l.radius || 2,
            }}
          >
            <strong>{l.name}</strong>
            <span
              style={{ background: l.accent, width: i % 2 ? "50%" : "80%" }}
            />
            <span style={{ background: l.ink, width: "65%" }} />
          </button>
        ))}
      </div>
    </details>
  );
}

let copied: Style | undefined;
export function QuickStyle({ b, p }: { b: NodeBlock; p: Palette }) {
  const [ready, mark] = useState(!!copied);
  const s = resolveStyle(b.style, p),
    type = "content" in b ? b.content.type : "section";
  const [field, choose] = useState<"color" | "background" | "borderColor">(
    "color",
  );
  const bold =
    (s.weight ??
      (["header", "otp", "button", "card", "brand"].includes(type)
        ? "700"
        : p.typography.weight)) === "700";
  const apply = (patch: Style) =>
    edit((n) => {
      n.style = { ...n.style, ...patch };
    });
  const reading = contrast(type, s, p);
  if (type === "spacer") return null;
  return (
    <div className="quickStyle">
      <div className="formatBar">
        {(["left", "center", "right"] as const).map((value, i) => {
          const Icon = [AlignLeft, AlignCenter, AlignRight][i]!;
          return (
            <button
              key={value}
              title={"Align " + value}
              aria-label={"Align " + value}
              aria-pressed={
                (s.align ?? (type === "otp" ? "center" : "left")) === value
              }
              onClick={() => apply({ align: value })}
            >
              <Icon />
            </button>
          );
        })}
        <button
          title="Bold"
          aria-label="Bold"
          aria-pressed={bold}
          onClick={() => apply({ weight: bold ? "400" : "700" })}
        >
          <Bold />
        </button>
        <button
          title="Copy style"
          aria-label="Copy style"
          onClick={() => {
            copied = { ...b.style };
            mark(true);
          }}
        >
          <Copy />
        </button>
        <button
          title="Paste style"
          aria-label="Paste style"
          disabled={!ready}
          onClick={() =>
            edit((n) => {
              n.style = { ...copied };
            })
          }
        >
          <ClipboardPaste />
        </button>
      </div>
      <div className="formatBar">
        {(["color", "background", "borderColor"] as const).map((k, i) => (
          <button key={k} aria-pressed={field === k} onClick={() => choose(k)}>
            {["Text", "Fill", "Border"][i]}
          </button>
        ))}
      </div>
      <div className="swatches">
        {Array.from(
          new Set([
            ...Object.values(p.colors),
            "#FFFFFF",
            "#171826",
            "#B91C1C",
            "#FFD54A",
            "#00866C",
            "#315BDB",
            "#7029AB",
          ]),
        ).map((v) => (
          <button
            key={v}
            style={{ background: v }}
            title={v}
            aria-label={"Use " + v}
            aria-pressed={s[field] === v}
            onClick={() =>
              apply({
                [field]: v,
                ...(field === "borderColor" ? { border: s.border || 1 } : {}),
              })
            }
          />
        ))}
      </div>
      {"content" in b && "text" in b.content && (
        <>
          <div className="row spread">
            <small className={reading.ratio < 4.5 ? "danger" : ""}>
              Contrast {reading.ratio.toFixed(1)}:1
            </small>
            <B size="sm" onClick={() => apply({ color: reading.best })}>
              Auto contrast
            </B>
          </div>
          <div className="formatBar">
            <button
              onClick={() =>
                apply({
                  fontSize: 32,
                  lineHeight: 1.2,
                  weight: "700",
                  spacing: 0,
                })
              }
            >
              Display
            </button>
            <button
              onClick={() =>
                apply({
                  fontSize: 16,
                  lineHeight: 1.6,
                  weight: "400",
                  spacing: 0,
                })
              }
            >
              Body
            </button>
            <button
              onClick={() =>
                apply({
                  fontSize: 13,
                  lineHeight: 1.4,
                  weight: "600",
                  spacing: 1,
                })
              }
            >
              Caption
            </button>
          </div>
        </>
      )}{" "}
      <B
        size="sm"
        onClick={() =>
          change((d) => {
            for (const n of all(d))
              if (("content" in n ? n.content.type : "section") === type)
                n.style = { ...b.style };
          })
        }
      >
        Apply style to all {type} blocks
      </B>
    </div>
  );
}
