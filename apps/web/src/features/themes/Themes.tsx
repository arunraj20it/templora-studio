import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Import } from "../templates/Transfer";
import { json } from "../../services/files";
import { Plus, Download, Copy, Trash2, PenLine } from "lucide-react";
import { paletteSchema, type Palette } from "@arunraj.today/templora-core/design";
import { db } from "../../services/db";
import { uid, presets, builtins } from "../../lib/catalog";
import { B, Icon, Modal, fail } from "../../components/ui";
import { Color, Field, Address, fonts, weights } from "../editor/Properties";
import { Preview } from "../preview/Preview";
export const fork = (p: Palette, name = p.name + " copy") => ({
  ...structuredClone(p),
  id: uid(),
  name,
});
async function drop(t: Palette) {
  if ((await db.drafts.toArray()).some((d) => d.doc.theme === t.id))
    return alert(
      "Change the theme on designs using this preset before deleting it.",
    );
  if (confirm("Delete " + t.name + "?")) await db.themes.delete(t.id);
}
export function Themes() {
  const saved = useLiveQuery(() => db.themes.toArray()) ?? [],
    [theme, open] = useState<Palette>();
  return (
    <>
      <div className="row title spread wrap">
        <div>
          <h1>Themes</h1>
          <p>Reusable brand styles for your emails.</p>
        </div>
        <div className="row">
          <Import theme />
          <B
            variant="default"
            onClick={() => open(fork(presets[0]!, "New theme"))}
          >
            <Plus />
            Create theme
          </B>
        </div>
      </div>
      <div className="cards">
        {[...presets, ...saved].map((t) => (
          <article key={t.id}>
            <div style={{ background: t.colors.background, padding: 20 }}>
              <div
                style={{
                  background: t.colors.surface,
                  borderRadius: t.radius,
                  color: t.colors.secondary,
                  padding: 17,
                  fontFamily: t.typography.fontFamily,
                  fontSize: 23,
                }}
              >
                {t.brand.companyName}
                <div className="row mt-4">
                  {Object.values(t.colors).map((v, i) => (
                    <span
                      key={i}
                      style={{
                        background: v,
                        width: 23,
                        height: 23,
                        borderRadius: 20,
                        border: "1px solid #8883",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <section>
              <h3>{t.name}</h3>
              <small>{presets.includes(t) ? "Built-in" : "Custom"}</small>
              <div className="row actions">
                <B
                  size="sm"
                  onClick={() => open(presets.includes(t) ? fork(t) : t)}
                >
                  <PenLine />
                  {presets.includes(t) ? "Customize" : "Edit"}
                </B>
                <Icon title="Export theme" onClick={() => json(t)}>
                  <Download />
                </Icon>
                <Icon
                  title="Duplicate theme"
                  onClick={() => db.themes.add(fork(t)).catch(fail)}
                >
                  <Copy />
                </Icon>
                {!presets.includes(t) && (
                  <Icon
                    title="Delete theme"
                    onClick={() => drop(t).catch(fail)}
                  >
                    <Trash2 />
                  </Icon>
                )}
              </div>
            </section>
          </article>
        ))}
      </div>
      {theme && (
        <Modal close={() => open(undefined)} title="Theme settings">
          <ThemeForm initial={theme} done={() => open(undefined)} />
        </Modal>
      )}
    </>
  );
}
function ThemeForm({ initial, done }: { initial: Palette; done: () => void }) {
  const [p, set] = useState(initial),
    [preview, show] = useState(false),
    [error, err] = useState("");
  const t = p.typography;
  function update(fn: (v: Palette) => void) {
    const v = structuredClone(p);
    fn(v);
    set(v);
  }
  async function save() {
    const valid = paletteSchema.parse(p);
    if (
      (await db.themes.get(p.id)) &&
      !confirm(
        "Update all designs inheriting this theme? Local style overrides will be preserved.",
      )
    )
      return;
    await db.themes.put(valid);
    done();
  }
  return (
    <div className="stack">
      <Field
        name="Theme name"
        value={p.name}
        on={(v) => update((x) => (x.name = v))}
      />
      <h4>Brand</h4>
      <Field
        name="Company name"
        value={p.brand.companyName}
        on={(v) => update((x) => (x.brand.companyName = v))}
      />
      {(["logo", "website"] as const).map((k) => (
        <Address
          name={k}
          key={k}
          value={p.brand[k] ?? ""}
          on={(v) => update((x) => (x.brand[k] = v || undefined))}
        />
      ))}
      <Field
        name="Contact details"
        value={p.brand.contact ?? ""}
        on={(v) => update((x) => (x.brand.contact = v))}
      />
      <Field
        name="Footer text"
        value={p.footer ?? ""}
        on={(v) => update((x) => (x.footer = v || undefined))}
      />
      <h4>Colors</h4>
      <div className="pair">
        {(Object.keys(p.colors) as (keyof Palette["colors"])[]).map((k) => (
          <Color
            key={k}
            name={k}
            value={p.colors[k] ?? p.colors.background}
            on={(v) => update((x) => (x.colors[k] = v))}
          />
        ))}
      </div>
      <h4>Typography</h4>
      <div className="pair">
        <Field
          name="Font family"
          options={fonts}
          value={t.fontFamily}
          on={(v) =>
            update((x) => (x.typography.fontFamily = v as typeof t.fontFamily))
          }
        />
        <Field
          name="Weight"
          options={weights}
          value={t.weight}
          on={(v) =>
            update((x) => (x.typography.weight = v as typeof t.weight))
          }
        />
        {(["headingSize", "bodySize", "lineHeight"] as const).map((k) => (
          <Field
            key={k}
            name={k}
            step={k === "lineHeight" ? 0.05 : 1}
            value={t[k]}
            on={(v) => update((x) => (x.typography[k] = +v))}
          />
        ))}
      </div>
      <h4>Buttons</h4>
      <div className="pair">
        <Color
          name="Button background"
          value={p.button.background ?? p.colors.primary}
          on={(v) => update((x) => (x.button.background = v))}
        />
        <Color
          name="Button text"
          value={p.button.color}
          on={(v) => update((x) => (x.button.color = v))}
        />
        <Field
          name="Radius"
          value={p.radius}
          on={(v) => update((x) => (x.radius = +v))}
        />
        <Field
          name="Button padding"
          value={p.button.padding}
          on={(v) => update((x) => (x.button.padding = +v))}
        />
      </div>
      <h4>Layout</h4>
      <div className="pair">
        {(["width", "padding", "spacing"] as const).map((k) => (
          <Field
            key={k}
            name={k}
            value={p.layout[k]}
            on={(v) => update((x) => (x.layout[k] = +v))}
          />
        ))}
      </div>
      {preview && <Preview doc={builtins[2]!} p={p} />}
      {error && <p className="danger">{error}</p>}
      <div className="row">
        <B onClick={() => show(!preview)}>Preview theme</B>
        <B
          variant="default"
          onClick={() => save().catch((e) => err(e.message))}
        >
          Save theme
        </B>
      </div>
    </div>
  );
}
