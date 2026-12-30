import { alignmentPatch } from "./alignment";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import type { Palette } from "@arunraj.today/templora-core/design";
import { B, Modal } from "../../components/ui";
import { useEditor, change, get, find, all } from "../../stores/editor";
import { db } from "../../services/db";
import { save } from "../../hooks/persistence";
import { Preview } from "../preview/Preview";
import { ask, propose, review } from "./generation";
import { SelectModel } from "./Settings";
import { Waiting } from "./Waiting";
import { useModel, useRequest } from "./Generator";
export function Assistant({ p }: { p: Palette }) {
  const [open, show] = useState(false);
  return (
    <>
      <B size="sm" onClick={() => show(true)}>
        <Sparkles />
        Ask AI
      </B>
      {open && (
        <Modal title="Design assistant" close={() => show(false)}>
          <Panel p={p} close={() => show(false)} />
        </Modal>
      )}
    </>
  );
}
function Panel({ p, close }: { p: Palette; close: () => void }) {
  const nav = useNavigate();
  const models = useModel(),
    req = useRequest(),
    d = useEditor((s) => s.draft!),
    selected = useEditor((s) => s.selected);
  const [scope, set] = useState(selected),
    [prompt, write] = useState(""),
    [candidate, preview] = useState<ReturnType<typeof propose>>();
  const [original, compare] = useState(false);
  const block = find(d, scope);
  const nodes = all(d);
  const alignment = alignmentPatch(prompt, nodes, block);
  async function suggest(signal: AbortSignal) {
    preview(undefined);
    compare(false);
    if (alignment) {
      const { updates } = alignment;
      if (!updates.length)
        throw Error(
          "No matching blocks in this scope. Choose another block or the whole design.",
        );
      preview(propose({ updates }, d.doc, p, scope));
      return;
    }
    if (!models.value) return;
    const raw = await ask(
      models.value,
      JSON.stringify({
        mode: scope ? "selection" : "template",
        current: block ?? { template: d.doc, colors: p.colors },
        prompt,
      }),
      signal,
      "edit",
      req.report,
    );
    const result = propose(raw, d.doc, p, scope);
    if (review(result.design, result.theme)) preview(result);
  }
  async function apply() {
    if (!candidate || get().draft?.doc !== d.doc)
      throw Error("The draft changed. Request a new suggestion.");
    if (p.id !== candidate.theme.id) await db.themes.add(candidate.theme);
    change((draft) => {
      draft.doc = candidate.design;
    });
    close();
  }
  return (
    <div className={"stack agentPanel" + (candidate ? " comparing" : "")}>
      {" "}
      <div className="stack">
        <fieldset className="stack" disabled={req.busy}>
          <div className="agentIntro">
            <Sparkles />
            <div>
              <strong>What should change?</strong>
              <small>
                Preview edits before applying. You can undo them in the editor.
              </small>
            </div>
          </div>
          <label>
            Scope
            <select
              value={scope}
              onChange={(e) => {
                set(e.target.value);
                preview(undefined);
              }}
            >
              <option value="">Whole design</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.id === selected ? "Selected block · " : ""}
                  {"content" in n ? n.content.type : "Section"} ·{" "}
                  {"content" in n && "text" in n.content
                    ? n.content.text.slice(0, 36)
                    : n.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            Requested changes
            <textarea
              value={prompt}
              maxLength={3000}
              placeholder="Center the heading, align the body left and make the button dark red."
              onChange={(e) => {
                write(e.target.value);
                preview(undefined);
              }}
            />
          </label>
          <div className="row wrap">
            {(scope
              ? [
                  "Align left",
                  "Center",
                  "Align right",
                  "Increase contrast",
                  "Shorten the copy",
                ]
              : [
                  "Center headings",
                  "Right align buttons",
                  "Left align text",
                  "Make the layout more spacious",
                ]
            ).map((text) => (
              <B
                key={text}
                size="sm"
                onClick={() => {
                  write(text);
                  preview(undefined);
                }}
              >
                {text}
              </B>
            ))}
          </div>
          {alignment ? (
            <small>Local alignment preview · No provider request needed.</small>
          ) : (
            <>
              <SelectModel {...models} />
              <small>
                This sends your instructions and the selected content to the
                chosen provider. A whole design includes links, variables and
                examples. Remove sensitive data first.
              </small>
            </>
          )}
          <div className="row wrap">
            <B
              variant="default"
              disabled={(!models.value && !alignment) || !prompt.trim()}
              onClick={() => req.run(suggest)}
            >
              Suggest changes
            </B>
            <Link
              className="accent"
              to="/generate"
              onClick={async (e) => {
                e.preventDefault();
                if (await save()) nav("/generate");
              }}
            >
              Generate a new draft
            </Link>
          </div>
        </fieldset>
        {req.busy && (
          <Waiting
            config={models.value}
            cancel={req.cancel}
            status={req.status}
          />
        )}
        {req.error && (
          <p role="alert" className="danger">
            {req.error}
          </p>
        )}
      </div>
      {candidate && (
        <>
          <section className="stack">
            <div className="row spread">
              <h3>Proposed changes</h3>
              <B size="sm" onClick={() => compare(!original)}>
                {original ? "Show changes" : "Show original"}
              </B>
            </div>
            <p>{candidate.summary.join(" · ")}</p>
            <Preview
              doc={original ? d.doc : candidate.design}
              p={original ? p : candidate.theme}
            />
            <div className="row">
              <B
                variant="default"
                disabled={req.busy}
                onClick={() => req.run(apply)}
              >
                Apply changes
              </B>
              <B onClick={() => preview(undefined)}>Reject</B>
            </div>
          </section>{" "}
        </>
      )}
    </div>
  );
}
