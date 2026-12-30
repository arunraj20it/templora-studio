import { Looks, QuickStyle } from "./DesignTools";
import { Picker } from "../assets/Assets";
import { Sharing } from "../components/Saved";
import { useRef } from "react";
import {
  type NodeBlock,
  resolveStyle,
  type Style,
  type Palette,
} from "@arunraj.today/templora-core/design";
import { url } from "@arunraj.today/templora-core/schema";
import {
  change,
  edit,
  find,
  useEditor,
  set,
  all,
  insert,
} from "../../stores/editor";
import { categories } from "../../lib/catalog";
import { B } from "../../components/ui";
export function Color({
  name,
  value,
  on,
}: {
  name: string;
  value: string;
  on: (s: string) => void;
}) {
  return (
    <label>
      {name}
      <div className="row">
        <input
          aria-label={name + " picker"}
          type="color"
          value={/^#[a-f0-9]{6}$/i.test(value) ? value : "#000000"}
          onChange={(e) => on(e.target.value)}
        />
        <input
          aria-label={name}
          value={value}
          pattern="#[a-fA-F0-9]{6}"
          onChange={(e) => on(e.target.value)}
        />
      </div>
    </label>
  );
}
export function Field({
  name,
  value,
  on,
  min = 0,
  max = 800,
  step = 1,
  options,
}: {
  name: string;
  value: string | number;
  on: (s: string) => void;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
}) {
  return (
    <label>
      {name}
      {options ? (
        <select value={value} onChange={(e) => on(e.target.value)}>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : (
        <input
          type={typeof value === "number" ? "number" : "text"}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => on(e.target.value)}
        />
      )}
    </label>
  );
}
export function Address({
  name,
  value,
  on,
}: {
  name: string;
  value: string;
  on: (s: string) => void;
}) {
  return (
    <>
      <Field name={name} value={value} on={on} />
      {value &&
        !url.safeParse(value).success &&
        !/^\{\{\w+\}\}$/.test(value) && (
          <small className="danger">Use a public HTTPS URL.</small>
        )}
    </>
  );
}
export const fonts = ["Arial", "Georgia", "Verdana", "Tahoma"],
  weights = ["400", "500", "600", "700"];
export function Properties({ p, themes }: { p: Palette; themes: Palette[] }) {
  const d = useEditor((s) => s.draft!),
    id = useEditor((s) => s.selected),
    b = find(d, id);
  return (
    <aside className="props" key={id}>
      <div className="row spread">
        <h2>Properties</h2>
        {b && (
          <B size="sm" onClick={() => set({ selected: "" })}>
            Email
          </B>
        )}
      </div>
      <label>
        Theme
        <select
          value={d.doc.theme}
          onChange={(e) =>
            change((v) => {
              v.doc.theme = e.target.value;
            })
          }
        >
          {themes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <Looks />
      {b ? (
        <Inspector key={id} b={b} p={p} />
      ) : (
        <div className="stack">
          <h4>Email settings</h4>
          {(["name", "subject", "description"] as const).map((k) => (
            <Field
              key={k}
              name={k}
              value={d.doc[k]}
              on={(s) =>
                change((v) => {
                  v.doc[k] = s;
                }, k)
              }
            />
          ))}
          <Field
            name="Category"
            options={Object.keys(categories)}
            value={d.doc.category}
            on={(s) =>
              change((v) => {
                v.doc.category = s as typeof d.doc.category;
              })
            }
          />
          <Field
            name="Email width"
            value={d.doc.width ?? p.layout.width}
            min={320}
            on={(s) =>
              change((v) => {
                v.doc.width = +s;
              }, "width")
            }
          />
          <B
            size="sm"
            onClick={() =>
              change((v) => {
                delete v.doc.width;
              })
            }
          >
            Use theme width
          </B>
          <p>Select a block to customize it.</p>
        </div>
      )}
    </aside>
  );
}
function Inspector({ b, p }: { b: NodeBlock; p: Palette }) {
  const d = useEditor((s) => s.draft!),
    ref = useRef<HTMLTextAreaElement>(null);
  const c = "content" in b ? b.content : null,
    s = resolveStyle(b.style, p),
    type = c?.type ?? "section",
    colors = p.colors,
    t = p.typography;
  const button = type === "button",
    image = type === "image",
    line = type === "divider",
    heading = type === "header",
    otp = type === "otp",
    foot = type === "footer" || type === "signature";
  function style(key: keyof Style, value: string | number) {
    edit((v) => {
      v.style = { ...v.style, [key]: value };
    }, key);
  }
  function property(key: string, value: string | number) {
    edit((v) => {
      if ("content" in v) Object.assign(v.content, { [key]: value });
    }, key);
  }
  const num = (
    key: keyof Style,
    name: string,
    n: number,
    max = 100,
    min = 0,
    step = 1,
  ) => (
    <Field
      name={name}
      value={Number(s[key] ?? n)}
      min={min}
      max={max}
      step={step}
      on={(v) => style(key, +v)}
    />
  );
  const color = (key: keyof Style, name: string, fallback: string) => (
    <Color
      name={name}
      value={String(s[key] ?? fallback)}
      on={(v) => style(key, v)}
    />
  );
  const columns = all(d).filter((n) => "columns" in n);
  return (
    <div className="stack">
      <h4>{heading ? "Heading" : type}</h4>
      <QuickStyle b={b} p={p} />
      {!image && type !== "spacer" && (
        <label>
          Theme colors
          <select
            value={b.style?.tone ?? ""}
            onChange={(e) => {
              const tone = e.target.value as Style["tone"];
              edit((node) => {
                const next: Style = { ...node.style };
                delete next.color;
                delete next.background;
                delete next.borderColor;
                if (tone) next.tone = tone;
                else delete next.tone;
                node.style = next;
              }, "tone");
            }}
          >
            <option value="">Default</option>
            {line ? (
              <option value="rule">Accent line</option>
            ) : (
              ["accent", "ink", "tint", "paper", "highlight", "outline"].map(
                (v) => (
                  <option key={v} value={v}>
                    {v[0]!.toUpperCase() + v.slice(1)}
                  </option>
                ),
              )
            )}
          </select>
          <small>Selecting a preset resets local color overrides.</small>
        </label>
      )}
      {c && "text" in c && (
        <>
          <label>
            {button ? "Button text" : otp ? "OTP variable" : "Content"}
            <textarea
              ref={ref}
              rows={button ? 2 : 4}
              value={c.text}
              onChange={(e) => property("text", e.target.value)}
            />
          </label>
          <select
            aria-label="Insert variable"
            value=""
            onChange={(e) => {
              const r = ref.current!;
              property(
                "text",
                c.text.slice(0, r.selectionStart) +
                  "{{" +
                  e.target.value +
                  "}}" +
                  c.text.slice(r.selectionEnd),
              );
              r.focus();
            }}
          >
            <option value="" disabled>
              Insert variable
            </option>
            {Object.keys(d.doc.variables).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </>
      )}
      {otp && (
        <Field
          name="Expiry information"
          value={b.expiry ?? ""}
          on={(v) =>
            edit((n) => {
              n.expiry = v;
            }, "expiry")
          }
        />
      )}
      {c && "url" in c && (
        <Address
          name={image ? "Image URL" : "Destination URL"}
          value={c.url}
          on={(v) =>
            change((x) => {
              const n = find(x, b.id)!;
              if ("content" in n && "url" in n.content) n.content.url = v;
              delete x.images?.[b.id];
            }, b.id + "url")
          }
        />
      )}
      {c?.type === "image" && (
        <>
          <Picker id={b.id} />
          <Field
            name="Alternative text"
            value={c.alt}
            on={(v) => property("alt", v)}
          />
          <Address
            name="Link URL"
            value={b.href ?? ""}
            on={(v) =>
              edit((n) => {
                n.href = v || undefined;
              }, "href")
            }
          />
        </>
      )}
      {foot && (
        <>
          <p>{p.brand.companyName}</p>
          {c?.type === "signature" && (
            <B
              size="sm"
              onClick={() =>
                edit((n) => {
                  if ("content" in n)
                    n.content = {
                      type: "footer",
                      text: p.footer ?? p.brand.companyName,
                    };
                })
              }
            >
              Customize footer
            </B>
          )}
          {b.links?.map((l, i) => (
            <div key={i}>
              <Field
                name="Link label"
                value={l.label}
                on={(v) =>
                  edit((n) => {
                    n.links![i]!.label = v;
                  }, "label" + i)
                }
              />
              <Address
                name="Website"
                value={l.url}
                on={(v) =>
                  edit((n) => {
                    n.links![i]!.url = v;
                  }, "url" + i)
                }
              />
              <B
                size="sm"
                onClick={() =>
                  edit((n) => {
                    n.links!.splice(i, 1);
                  })
                }
              >
                Remove link
              </B>
            </div>
          ))}
          <B
            size="sm"
            onClick={() =>
              edit((n) => {
                (n.links ??= []).push({
                  label: "Website",
                  url: p.brand.website ?? "https://example.com",
                });
              })
            }
          >
            Add social link
          </B>
        </>
      )}
      {c?.type === "spacer" ? (
        <Field
          name="Height"
          min={1}
          max={100}
          value={c.height}
          on={(v) => property("height", +v)}
        />
      ) : (
        <>
          {heading && (
            <Field
              name="Level"
              options={["h1", "h2", "h3", "h4"]}
              value={s.level ?? "h1"}
              on={(v) => style("level", v)}
            />
          )}
          {c && !line && !image && (
            <>
              <h4>Typography</h4>
              <Field
                name="Font family"
                options={fonts}
                value={s.fontFamily ?? t.fontFamily}
                on={(v) => style("fontFamily", v)}
              />
              <div className="pair">
                {num(
                  "fontSize",
                  "Font size",
                  heading ? t.headingSize : otp ? 32 : foot ? 13 : t.bodySize,
                  72,
                  8,
                )}
                <Field
                  name="Weight"
                  options={weights}
                  value={
                    s.weight ?? (button || heading || otp ? "700" : t.weight)
                  }
                  on={(v) => style("weight", v)}
                />
                {num(
                  "lineHeight",
                  "Line height",
                  heading ? 1.25 : t.lineHeight,
                  3,
                  1,
                  0.05,
                )}
                {num("spacing", "Letter spacing", otp ? 5 : 0)}
              </div>
            </>
          )}
          <Field
            name="Alignment"
            options={["left", "center", "right"]}
            value={s.align ?? (otp ? "center" : "left")}
            on={(v) => style("align", v)}
          />
          {!image &&
            color(
              "color",
              line ? "Color" : "Text color",
              button
                ? p.button.color
                : line
                  ? colors.border
                  : heading || otp
                    ? colors.secondary
                    : foot
                      ? colors.muted
                      : colors.text,
            )}
        </>
      )}
      {!line &&
        color(
          "background",
          "Background",
          button
            ? (p.button.background ?? colors.primary)
            : otp || type === "card"
              ? colors.background
              : colors.surface,
        )}
      <h4>Dimensions</h4>
      <div className="pair">
        {(image || button || line || !c) &&
          num("width", "Width", button ? 160 : image ? 480 : 500, 800, 1)}
        {(image || button) &&
          num("height", "Height", button ? 48 : 200, 800, 1)}
        {!line &&
          type !== "spacer" &&
          num("padding", "Padding", button ? p.button.padding : otp ? 20 : 0)}
        {!line && type !== "spacer" && num("radius", "Radius", p.radius)}
        {type !== "spacer" &&
          num("border", line ? "Thickness" : "Border", line ? 1 : 0, 20)}
        {num("margin", "Margin", 10)}
      </div>
      {!line &&
        !!s.border &&
        color("borderColor", "Border color", colors.border)}
      <B
        onClick={() =>
          edit((n) => {
            delete n.style;
          })
        }
      >
        Reset to theme
      </B>
      {c && columns.length > 0 && (
        <select
          aria-label="Move to column"
          value=""
          onChange={(e) =>
            insert(b, "", e.target.value === "root" ? "" : e.target.value, true)
          }
        >
          <option disabled value="">
            Move to…
          </option>
          <option value="root">Main canvas</option>
          {columns.flatMap((v, i) =>
            "columns" in v
              ? v.columns.map((_, j) => (
                  <option key={v.id + j} value={v.id + ":" + j}>
                    Section {i + 1} · Column {j + 1}
                  </option>
                ))
              : [],
          )}
        </select>
      )}
      <Sharing block={b} />
    </div>
  );
}
