import {
  resolveStyle,
  type Design,
  type Palette,
  type Leaf,
} from "@arunraj.today/templora-core/design";
import { presets } from "../../lib/catalog";

// Scale the editable blocks with the card's container. No iframe, network or MJML work per tile.
export function Thumb({ t, themes }: { t: Design; themes: Palette[] }) {
  const p =
    presets.find((v) => v.id === t.theme) ??
    themes.find((v) => v.id === t.theme) ??
    presets[0]!;
  const { colors: c, typography: f } = p;
  const unit = (v: number) => (100 * v) / (t.width ?? p.layout.width) + "cqw";
  const display = (v: string) =>
    v.replace(
      /{{(\w+)}}/g,
      (_, key) => t.variables[key]?.example ?? t.variables[key]?.default ?? key,
    );
  function leaf(n: Leaf) {
    const b = n.content,
      s = resolveStyle(n.style, p);
    const head = b.type === "header",
      brand = b.type === "brand",
      cta = b.type === "button",
      otp = b.type === "otp",
      card = otp || b.type === "card",
      foot = b.type === "signature" || b.type === "footer",
      line = b.type === "divider";
    const align = s.align ?? (otp ? "center" : "left");
    const text =
      "text" in b
        ? display(b.type === "html" ? b.text.replace(/<[^>]+>/g, "") : b.text)
        : brand
          ? p.brand.companyName
          : foot
            ? (p.footer ?? p.brand.companyName)
            : b.type === "image"
              ? b.alt
              : "";
    return (
      <div
        key={n.id}
        style={{
          padding:
            s.margin == null ? unit(10) + " " + unit(25) : unit(s.margin),
          textAlign: align,
        }}
      >
        {line ? (
          <div
            style={{
              borderTop:
                Math.max(1, (s.border ?? 1) / 2) +
                "px solid " +
                (s.color ?? c.border),
              width: s.width ? unit(s.width) : undefined,
              margin: align === "center" ? "auto" : undefined,
            }}
          />
        ) : (
          <div
            style={{
              color:
                s.color ??
                (head || card
                  ? c.secondary
                  : brand
                    ? c.primary
                    : cta
                      ? p.button.color
                      : foot
                        ? c.muted
                        : c.text),
              background:
                s.background ??
                (card
                  ? c.background
                  : cta
                    ? (p.button.background ?? c.primary)
                    : undefined),
              fontFamily: s.fontFamily ?? (otp ? "monospace" : f.fontFamily),
              fontWeight:
                s.weight ?? (head || brand || cta || card ? 700 : f.weight),
              fontSize: unit(
                s.fontSize ??
                  (head
                    ? f.headingSize
                    : brand
                      ? 20
                      : otp
                        ? 32
                        : foot
                          ? 13
                          : f.bodySize),
              ),
              lineHeight: s.lineHeight ?? (head ? 1.25 : f.lineHeight),
              letterSpacing: unit(s.spacing ?? (otp ? 5 : 0)),
              padding:
                s.padding != null
                  ? unit(s.padding)
                  : cta
                    ? unit(p.button.padding) + " " + unit(24)
                    : card
                      ? unit(20)
                      : 0,
              borderRadius: unit(s.radius ?? (cta || card ? p.radius : 0)),
              border: s.border
                ? "1px solid " + (s.borderColor ?? c.border)
                : undefined,
              display: cta ? "inline-block" : "block",
              whiteSpace: "pre-line",
              overflowWrap: "anywhere",
              height: b.type === "spacer" ? unit(b.height) : undefined,
            }}
          >
            {text}
          </div>
        )}
      </div>
    );
  }
  const framed = t.blocks.some((b) => "columns" in b);
  return (
    <div
      className="thumb"
      aria-hidden="true"
      style={{ background: c.background }}
    >
      <div className="paper">
        <div
          style={{
            background: c.surface,
            borderRadius: unit(p.radius),
            padding: framed
              ? 0
              : unit(p.layout.spacing) + " " + unit(p.layout.padding),
          }}
        >
          {t.blocks.slice(0, 14).map((b) => {
            if ("content" in b) return leaf(b);
            const s = resolveStyle(b.style, p);
            return (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  background: s.background ?? c.surface,
                  padding: unit(s.padding ?? 16),
                  marginTop: unit(s.margin ?? 0),
                  borderRadius: unit(s.radius ?? p.radius),
                  border: s.border
                    ? "1px solid " + (s.borderColor ?? c.border)
                    : undefined,
                }}
              >
                {b.columns.map((col, i) => (
                  <div key={i} style={{ flex: 1, minWidth: 0 }}>
                    {col.slice(0, 10).map(leaf)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
