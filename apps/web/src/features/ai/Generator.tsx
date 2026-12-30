import { useState, useRef, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { paletteSchema, type Design } from "@arunraj.today/templora-core/design";
import { Sparkles } from "lucide-react";
import { presets, uid, categories } from "../../lib/catalog";
import { db, copy } from "../../services/db";
import { B } from "../../components/ui";
import { SelectModel, useConfigs } from "./Settings";
import { Waiting } from "./Waiting";
import type { Config } from "./providers";
import { ask, generated, review, problem } from "./generation";
export function useModel() {
  const data = useConfigs(),
    [override, set] = useState<Config>();
  return {
    value:
      override ??
      data?.list.find((v) => v.kind === data.preferred) ??
      data?.list[0],
    on: set,
  };
}
export function useRequest() {
  const ref = useRef<AbortController | null>(null),
    [busy, wait] = useState(false),
    [status, report] = useState(""),
    [error, err] = useState("");
  useEffect(() => () => ref.current?.abort(), []);
  async function run(job: (signal: AbortSignal) => Promise<void>) {
    if (ref.current) return;
    const controller = new AbortController();
    ref.current = controller;
    wait(true);
    report("");
    err("");
    try {
      await job(controller.signal);
    } catch (e) {
      err(problem(e));
    } finally {
      ref.current = null;
      wait(false);
    }
  }
  return {
    busy,
    error,
    run,
    status,
    report,
    cancel: () => ref.current?.abort(),
  };
}
let lastPrompt = "";
export function Generator() {
  const models = useModel(),
    request = useRequest(),
    nav = useNavigate();
  const list = [...presets, ...(useLiveQuery(() => db.themes.toArray()) ?? [])];
  const [prompt, describe] = useState(lastPrompt),
    [theme, choose] = useState("harbor"),
    [style, styleOf] = useState("Professional"),
    [brand, company] = useState(""),
    [logo, image] = useState(""),
    [color, tint] = useState(""),
    [category, select] = useState<Design["category"]>("communication");
  const p = list.find((v) => v.id === theme) ?? presets[0]!;
  async function generate(signal: AbortSignal) {
    if (!models.value) return;
    const palette =
      brand || logo || color
        ? paletteSchema.parse({
            ...p,
            id: uid(),
            name: (brand || p.name).slice(0, 230) + " · Custom",
            brand: {
              ...p.brand,
              companyName: brand || p.brand.companyName,
              logo: logo || p.brand.logo,
            },
            colors: { ...p.colors, primary: color || p.colors.primary },
          })
        : p;
    lastPrompt = prompt;
    const raw = await ask(
      models.value,
      "Return a full template, not a wrapper. Use brand for the logo. Design brief: " +
        JSON.stringify({
          prompt,
          style,
          category,
          company: palette.brand.companyName,
          colors: palette.colors,
          font: palette.typography.fontFamily,
          theme: palette.id,
        }),
      signal,
      "design",
      request.report,
    );
    const doc = generated(raw, palette, category);
    if (!review(doc, palette)) return;
    const path = await db.transaction("rw", db.drafts, db.themes, async () => {
      if (palette !== p) await db.themes.add(palette);
      return copy(doc);
    });
    nav(path);
  }
  return (
    <div className="stack">
      <h1>Generate an email</h1>
      <p>
        Every generation opens a new editable draft. Existing designs stay
        intact.
      </p>
      <div className="aiGrid">
        <fieldset className="box stack" disabled={request.busy}>
          <h2>Model</h2>
          <SelectModel {...models} />
        </fieldset>
        <section className="box stack">
          <fieldset className="stack" disabled={request.busy}>
            <h2>Design brief</h2>
            <label>
              Prompt
              <textarea
                value={prompt}
                maxLength={5000}
                rows={6}
                placeholder="Create a welcome email with a short checklist and one clear call to action."
                onChange={(e) => describe(e.target.value)}
              />
            </label>
            <div className="pair">
              <label>
                Category
                <select
                  value={category}
                  onChange={(e) => select(e.target.value as typeof category)}
                >
                  {Object.entries(categories).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Style
                <select value={style} onChange={(e) => styleOf(e.target.value)}>
                  {[
                    "Professional",
                    "Minimal",
                    "Friendly",
                    "Editorial",
                    "Bold",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Theme
                <select
                  value={theme}
                  onChange={(e) => {
                    choose(e.target.value);
                    tint("");
                  }}
                >
                  {list.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Primary color
                <input
                  type="color"
                  value={color || p.colors.primary}
                  onChange={(e) => tint(e.target.value)}
                />
              </label>
            </div>
            <label>
              Company (optional)
              <input
                value={brand}
                placeholder={p.brand.companyName}
                onChange={(e) => company(e.target.value)}
              />
            </label>
            <label>
              Logo URL (optional)
              <input
                value={logo}
                placeholder="https://"
                onChange={(e) => image(e.target.value)}
              />
            </label>
            <p>
              Your prompt, company, style and colors go to the provider. Avoid
              confidential data. The logo is applied locally.
            </p>
            <B
              variant="default"
              disabled={!models.value || !prompt.trim()}
              onClick={() => request.run(generate)}
            >
              <Sparkles />
              {request.busy ? "Generating…" : "Generate email"}
            </B>
          </fieldset>
          {request.busy && (
            <Waiting
              config={models.value}
              cancel={request.cancel}
              status={request.status}
            />
          )}
          {request.error && (
            <p role="alert" className="danger">
              {request.error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
