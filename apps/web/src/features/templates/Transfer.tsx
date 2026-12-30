import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, Download } from "lucide-react";
import { type Palette } from "@arunraj.today/templora-core/design";
import { db, copy } from "../../services/db";
import { desktop, saveNative } from "../../services/desktop";
import { example, clipboard } from "../../services/examples";
import { project, serialize, importPortable } from "../../services/project";
import { json, download, readJson } from "../../services/files";
import { uid, presets } from "../../lib/catalog";
import { useEditor } from "../../stores/editor";
import { B, Modal, fail } from "../../components/ui";
import { render } from "../preview/Preview";
export function Import({ theme = false }: { theme?: boolean }) {
  const file = useRef<HTMLInputElement>(null),
    nav = useNavigate();
  async function handle(f: File) {
    if (!theme) {
      const path = await importPortable(f);
      if (path) {
        nav(path);
        return;
      }
    }
    const data = await readJson(f, theme);
    if ("blocks" in data) {
      if (
        !presets.some((p) => p.id === data.theme) &&
        !(await db.themes.get(data.theme))
      )
        throw Error("Import the matching theme first: " + data.theme);
      nav(await copy(data));
    } else {
      if (presets.some((p) => p.id === data.id)) {
        if (confirm("This is a built-in theme. Import as a custom copy?"))
          await db.themes.add({
            ...data,
            id: uid(),
            name: data.name + " copy",
          });
        return;
      }

      if (
        (await db.themes.get(data.id)) &&
        !confirm("Replace the saved theme and update designs that use it?")
      )
        return;
      await db.themes.put(data);
    }
  }
  return (
    <>
      <input
        ref={file}
        type="file"
        hidden
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handle(f).catch(fail);
          e.target.value = "";
        }}
      />
      <B onClick={() => file.current?.click()}>
        <Upload />
        Import {theme ? "theme" : desktop ? "project or JSON" : "JSON"}
      </B>
    </>
  );
}
export function Export({ p }: { p: Palette }) {
  const [open, show] = useState(false),
    [error, err] = useState(""),
    [message, note] = useState(""),
    [code, snippet] = useState(""),
    d = useEditor((s) => s.draft!);
  async function send(format: string) {
    err("");
    note("");
    snippet("");
    try {
      if (format === "save" || format === "saveAs") {
        if (
          await saveNative(
            d.id + ".templora.json",
            serialize(await project(d, p)),
            d.id,
            format === "saveAs",
          )
        )
          note("Project file saved.");
        return;
      }
      if (format === "project")
        return download(
          d.id + ".templora.json",
          serialize(await project(d, p)),
          "application/json",
        );
      if (format === "theme") return json(p);
      if (Object.keys(d.images ?? {}).length)
        throw Error(
          "Replace local images with public HTTPS URLs before exporting. Local files and blob URLs cannot load in inboxes.",
        );
      if (format === "json" || format === "v1")
        return json(d.doc, format === "v1");
      const result = await render(d.doc, p);
      if (format === "copy" || format === "rich") {
        await clipboard(format, result.html, result.text);
        note("Copied to clipboard.");
        return;
      }
      if (format === "node" || format === "python") {
        const body = example(d.doc, format, result.subject);
        snippet(body);
        note(
          format === "node"
            ? "Save the editable project alongside this module."
            : "Save the HTML and plain text alongside this script.",
        );
        return download(
          d.id + (format === "node" ? ".mjs" : ".py"),
          body,
          "text/plain",
        );
      }
      download(
        d.id + "." + format,
        format === "html" ? result.html : result.text,
        format === "html" ? "text/html" : "text/plain",
      );
    } catch (e) {
      err(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <>
      <B size="sm" onClick={() => show(true)}>
        <Download />
        Export
      </B>
      {open && (
        <Modal title="Export email" close={() => show(false)}>
          <p>
            Editable projects include theme and local image snapshots. HTML and
            text include preview values. Use public HTTPS images. Export a
            custom theme alongside its template.
          </p>
          <div className="row wrap">
            {Object.entries({
              ...(desktop
                ? { save: "Save project", saveAs: "Save project as…" }
                : { project: "Editable project" }),
              json: "Template JSON",
              theme: "Theme JSON",
              html: "HTML",
              txt: "Plain text",
              v1: "Legacy v1 JSON",
              copy: "Copy HTML source",
              rich: "Copy formatted content",
              node: "Node.js example",
              python: "Python example",
            }).map(([k, v]) => (
              <B key={k} onClick={() => send(k)}>
                {v}
              </B>
            ))}
          </div>
          <small>
            Source copy gives you markup. Formatted copy is for rich editors.
            Gmail and Outlook may change or remove formatting. Download HTML for
            integrations.
          </small>
          {message && <p role="status">{message}</p>}
          {code && (
            <>
              <textarea className="w-full" readOnly value={code} />
              <B
                onClick={() =>
                  clipboard("copy", code, "")
                    .then(() => note("Example copied."))
                    .catch((e) => err(e.message))
                }
              >
                Copy example
              </B>
            </>
          )}
          {error && (
            <pre role="alert" className="danger whitespace-pre-wrap">
              {error}
            </pre>
          )}
        </Modal>
      )}
    </>
  );
}
