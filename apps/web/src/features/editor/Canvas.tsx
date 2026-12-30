import { useEditor, set, duplicate, move, remove } from "../../stores/editor";
import { url } from "@arunraj.today/templora-core/schema";
import { LocalImage } from "../assets/Assets";
import { Saved } from "../components/Saved";
import { Tile, Slot } from "./Drag";
import { useDraggable } from "@dnd-kit/core";
import { Fragment, useEffect, memo } from "react";
import { groups } from "../components/library";
import { useState, type CSSProperties } from "react";
import {
  Search,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  GripVertical,
  Image,
} from "lucide-react";
import { Icon } from "../../components/ui";
import {
  resolveStyle,
  type NodeBlock,
  type Palette,
} from "@arunraj.today/templora-core/design";
export const Tools = memo(function Tools() {
  const [q, search] = useState("");
  return (
    <aside className="tools">
      <h2>Components</h2>
      <label className="search">
        <Search />
        <input
          placeholder="Search blocks…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {Object.entries(groups).map(([g, items]) => {
        const list = items.filter((i) =>
          i.name.toLowerCase().includes(q.toLowerCase()),
        );
        return list.length ? (
          <div key={g}>
            <h4>{g}</h4>
            <div className="tiles">
              {list.map(({ name, icon: I }) => (
                <Tile key={name} name={name}>
                  <I />
                </Tile>
              ))}
            </div>
          </div>
        ) : null;
      })}
      <Saved q={q} />
    </aside>
  );
});
export const BlockView = memo(function BlockViewImpl({
  b,
  p,
}: {
  b: NodeBlock;
  p: Palette;
}) {
  const drag = useDraggable({ id: b.id });
  const variables = useEditor((s) => s.draft!.doc.variables),
    imageId = useEditor((s) => s.draft!.images?.[b.id]),
    selected = useEditor((s) => s.selected === b.id),
    s = resolveStyle(b.style, p),
    c = "content" in b ? b.content : null;
  useEffect(() => {
    if (selected)
      document
        .querySelector('[data-block="' + b.id + '"]')
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected, b.id]);
  const show = (v: string) =>
    v.replace(
      /{{(\w+)}}/g,
      (m, k) => variables[k]?.example ?? variables[k]?.default ?? m,
    );
  const a = p.colors,
    t = p.typography;
  const heading = c?.type === "header",
    otp = c?.type === "otp",
    cta = c?.type === "button",
    foot = c?.type === "signature" || c?.type === "footer",
    card = c?.type === "card" || otp;
  const css: CSSProperties = {
    fontFamily: s.fontFamily ?? (otp ? "monospace" : t.fontFamily),
    fontSize:
      s.fontSize ??
      (heading
        ? t.headingSize
        : otp
          ? 32
          : foot
            ? 13
            : c?.type === "brand"
              ? 20
              : t.bodySize),
    fontWeight:
      s.weight ??
      (heading || card || cta || c?.type === "brand" ? 700 : t.weight),
    lineHeight: s.lineHeight ?? (heading ? 1.25 : t.lineHeight),
    color:
      s.color ??
      (heading || card
        ? a.secondary
        : cta
          ? p.button.color
          : foot
            ? a.muted
            : c?.type === "brand"
              ? a.primary
              : a.text),
    background:
      s.background ??
      (card
        ? a.background
        : cta
          ? (p.button.background ?? a.primary)
          : undefined),
    padding: s.padding ?? (cta ? p.button.padding + "px 24px" : card ? 20 : 0),
    borderRadius: s.radius ?? (card || cta ? p.radius : 0),
    border:
      s.border && c?.type !== "divider"
        ? s.border + "px solid " + (s.borderColor ?? a.border)
        : undefined,
    letterSpacing: s.spacing ?? (otp ? 5 : undefined),
    width: s.width,
    maxWidth: "100%",
    height: s.height,
    display: cta || s.width ? "inline-block" : "block",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  };
  return (
    <div
      ref={drag.setNodeRef}
      className={"block " + (selected ? "chosen" : "")}
      data-block={b.id}
      tabIndex={0}
      role="group"
      aria-label={c?.type ?? "Section"}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget)
          set({ selected: b.id });
      }}
      onClick={(e) => {
        e.stopPropagation();
        set({ selected: b.id });
      }}
      style={{
        textAlign: s.align ?? (otp ? "center" : "left"),
        padding: c ? (s.margin ?? "10px 25px") : 0,
        marginTop: !c ? s.margin : undefined,
      }}
    >
      <div className="controls" onClick={(e) => e.stopPropagation()}>
        <button
          aria-label="Drag block"
          style={{ touchAction: "none", cursor: "grab" }}
          {...drag.attributes}
          {...drag.listeners}
        >
          <GripVertical />
        </button>
        <Icon title="Move up" onClick={() => move(b.id, -1)}>
          <ArrowUp />
        </Icon>
        <Icon title="Move down" onClick={() => move(b.id, 1)}>
          <ArrowDown />
        </Icon>
        <Icon title="Duplicate block" onClick={() => duplicate(b.id)}>
          <Copy />
        </Icon>
        <Icon title="Delete block" onClick={() => remove(b.id)}>
          <Trash2 />
        </Icon>
      </div>
      <div style={css}>
        {"columns" in b ? (
          <div className="columns">
            {b.columns.map((col, i) => (
              <div className="col" key={b.id + ":" + i}>
                {col.map((n) => (
                  <Fragment key={n.id}>
                    <Slot before={n.id} column={b.id + ":" + i} />
                    <BlockView b={n} p={p} />
                  </Fragment>
                ))}
                <Slot column={b.id + ":" + i} />
              </div>
            ))}
          </div>
        ) : (
          c &&
          ("text" in c ? (
            show(c.text)
          ) : c.type === "brand" ? (
            p.brand.logo ? (
              <img src={p.brand.logo} width="120" alt={p.brand.companyName} />
            ) : (
              p.brand.companyName
            )
          ) : c.type === "divider" ? (
            <hr
              style={{
                width: s.width,
                maxWidth: "100%",
                marginInline: s.align === "center" ? "auto" : undefined,
                borderColor: s.color ?? a.border,
                borderTopWidth: s.border ?? 1,
              }}
            />
          ) : c.type === "spacer" ? (
            <div style={{ height: c.height }} />
          ) : c.type === "image" ? (
            imageId ? (
              <LocalImage id={imageId} alt={c.alt} />
            ) : url.safeParse(show(c.url)).success ? (
              <img
                src={show(c.url)}
                style={{
                  display: "inline",
                  borderRadius: s.radius,
                  width: s.width,
                  height: s.height,
                }}
                alt={c.alt}
              />
            ) : (
              <div className="empty">
                <Image />
                Choose image
              </div>
            )
          ) : (
            [p.footer ?? p.brand.companyName, p.brand.contact, p.brand.website]
              .filter(Boolean)
              .join(" · ")
          ))
        )}
        {b.links?.map((l, i) => (
          <span key={i} style={{ color: a.primary }}>
            {" "}
            {l.label}{" "}
          </span>
        ))}
      </div>
      {b.expiry && <small>{show(b.expiry)}</small>}
    </div>
  );
});
export function Canvas({ p, mobile }: { p: Palette; mobile: boolean }) {
  const d = useEditor((s) => s.draft!);
  return (
    <section
      className="stage"
      style={{ background: p.colors.background }}
      onClick={() => set({ selected: "" })}
    >
      <div
        className={"email" + (mobile ? " mobile" : "")}
        style={{
          background: p.colors.surface,
          width: mobile ? 375 : (d.doc.width ?? p.layout.width),
          padding: d.doc.blocks.some((n) => "columns" in n)
            ? 0
            : p.layout.spacing + "px " + p.layout.padding + "px",
          borderRadius: p.radius,
        }}
      >
        {d.doc.blocks.map((b) => (
          <Fragment key={b.id}>
            <Slot before={b.id} />
            <BlockView b={b} p={p} />
          </Fragment>
        ))}
        <Slot />
        {!d.doc.blocks.length && (
          <div className="empty">Choose a block to start</div>
        )}
      </div>
    </section>
  );
}
