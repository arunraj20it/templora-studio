import { useNavigate, useParams } from "react-router-dom";
import { Checks } from "./Checks";
import { Assistant } from "../ai/Assistant";
import { TestMail } from "../mail/Mail";
import { Export } from "../templates/Transfer";
import { Options } from "./Options";
import { save, usePersistence } from "../../hooks/persistence";
import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../services/db";
import { useEditor, history, set } from "../../stores/editor";
import { Properties } from "./Properties";
import { Drag } from "./Drag";
import { Canvas, Tools } from "./Canvas";
import { presets } from "../../lib/catalog";
import { Preview } from "../preview/Preview";
import { Variables } from "./Variables";
import { B, Icon } from "../../components/ui";
import { ArrowLeft, Monitor, Smartphone, Undo2, Redo2 } from "lucide-react";
import "../../styles/editor.css";
export default function Editor() {
  const { id } = useParams(),
    nav = useNavigate(),
    [variables, toggle] = useState(false),
    [error, err] = useState("");
  const { draft: d, mode, past, future, status } = useEditor();
  const themes = useLiveQuery(() => db.themes.toArray()) ?? [];
  usePersistence(id!, err);
  useEffect(() => {
    if (d?.id === id && mode === "Edit")
      document.querySelector(".props")?.scrollTo(0, 0);
  }, [d?.id, id, mode]);
  if (error)
    return (
      <div>
        {error}
        <button onClick={() => nav("/")}>Dashboard</button>
      </div>
    );
  if (!d || d.id !== id) return <p>Loading design…</p>;
  const p =
    [...presets, ...themes].find((t) => t.id === d.doc.theme) ?? presets[0]!;
  return (
    <div className="editor">
      <header className="row spread">
        <div className="row">
          <Icon
            title="Back to templates"
            onClick={async () => {
              if (await save()) nav("/templates");
            }}
          >
            <ArrowLeft />
          </Icon>
          <strong>{d.doc.name}</strong>
          <Options />
          <small
            role="status"
            className={status === "Save failed" ? "danger" : ""}
          >
            {status}
          </small>
        </div>
        <div className="row">
          <Icon title="Undo" disabled={!past.length} onClick={() => history()}>
            <Undo2 />
          </Icon>
          <Icon
            title="Redo"
            disabled={!future.length}
            onClick={() => history(true)}
          >
            <Redo2 />
          </Icon>
          <B
            size="sm"
            variant={mode === "Edit" ? "default" : "ghost"}
            onClick={() => set({ mode: "Edit" })}
          >
            Edit
          </B>
          <Icon
            title="Desktop"
            active={mode === "Desktop"}
            onClick={() => set({ mode: "Desktop" })}
          >
            <Monitor />
          </Icon>
          <Icon
            title="Mobile"
            active={mode === "Mobile"}
            onClick={() => set({ mode: "Mobile" })}
          >
            <Smartphone />
          </Icon>
          {["HTML", "Text"].map((m) => (
            <B
              key={m}
              size="sm"
              variant={mode === m ? "default" : "ghost"}
              onClick={() => set({ mode: m })}
            >
              {m}
            </B>
          ))}
          <B size="sm" onClick={() => toggle(!variables)}>
            Preview data
          </B>
          <Checks p={p} inspectBlock={() => toggle(false)} />
          <Assistant p={p} />
          <TestMail
            doc={d.doc}
            p={p}
            localImages={!!Object.keys(d.images ?? {}).length}
          />
          <Export p={p} />
          <B
            variant="default"
            size="sm"
            disabled={status === "Saving…"}
            onClick={() => save()}
          >
            Save
          </B>
        </div>
      </header>
      {mode === "Edit" ? (
        <Drag>
          <div className="work">
            <Tools />
            <Canvas p={p} mobile={false} />
            {variables ? (
              <Variables />
            ) : (
              <Properties p={p} themes={[...presets, ...themes]} />
            )}
          </div>
        </Drag>
      ) : (
        <div className="previewLayout">
          <Preview doc={d.doc} p={p} mode={mode} />
          {variables && <Variables />}
        </div>
      )}
    </div>
  );
}
