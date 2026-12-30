import { useState, useEffect } from "react";
import type { Design, Palette } from "@arunraj.today/templora-core/design";
type Result = { html: string; text: string; subject: string };
let worker: Worker | undefined;
let seq = 0;
export function render(doc: Design, theme: Palette) {
  const id = ++seq;
  const w = (worker ??= new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  }));
  return new Promise<Result>((resolve, reject) => {
    function done() {
      clearTimeout(timer);
      w.removeEventListener("message", receive);
      w.removeEventListener("error", failed);
    }
    function receive({ data }: MessageEvent) {
      if (data.id !== id) return;
      done();
      if (data.error) reject(Error(data.error));
      else resolve(data.result);
    }
    function failed(e: ErrorEvent) {
      done();
      worker = undefined;
      reject(Error(e.message || "Renderer failed to start"));
    }
    const timer = setTimeout(() => {
      done();
      w.terminate();
      worker = undefined;
      reject(Error("Rendering timed out"));
    }, 20000);
    w.addEventListener("message", receive);
    w.addEventListener("error", failed);
    w.postMessage({
      doc,
      theme,
      id,
      data: Object.fromEntries(
        Object.entries(doc.variables).map(([key, v]) => [
          key,
          v.example ?? v.default ?? "",
        ]),
      ),
    });
  });
}
export function Preview({
  doc,
  p,
  mode = "Desktop",
}: {
  doc: Design;
  p: Palette;
  mode?: string;
}) {
  const [result, show] = useState<Result>(),
    [error, err] = useState("");
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      render(doc, p)
        .then((v) => {
          if (!stale) {
            err("");
            show(v);
          }
        })
        .catch((e) => {
          if (!stale) err(e.message);
        });
    }, 180);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [doc, p]);
  return (
    <div className="preview">
      {error ? (
        <pre className="danger">{error}</pre>
      ) : !result ? (
        <p>Rendering email…</p>
      ) : mode === "HTML" || mode === "Text" ? (
        <pre>{mode === "HTML" ? result.html : result.text}</pre>
      ) : (
        <iframe
          title="Rendered email"
          sandbox=""
          referrerPolicy="no-referrer"
          width={mode === "Mobile" ? 375 : (doc.width ?? p.layout.width)}
          srcDoc={
            '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src https:; style-src &apos;unsafe-inline&apos;">' +
            result.html
          }
        />
      )}
    </div>
  );
}
