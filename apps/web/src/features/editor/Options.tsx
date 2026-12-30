import { Versions } from "../templates/Versions";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { builtins } from "../../lib/catalog";
import { copy } from "../../services/db";
import { change, useEditor, set } from "../../stores/editor";
import { save } from "../../hooks/persistence";
import { B, Icon, Modal, fail } from "../../components/ui";
export function Options() {
  const d = useEditor((s) => s.draft!),
    [active, show] = useState(false),
    nav = useNavigate();
  const original = builtins.find((t) => t.id === d.original);
  return (
    <>
      <Icon title="Template actions" onClick={() => show(true)}>
        <MoreHorizontal />
      </Icon>
      {active && (
        <Modal title="Template actions" close={() => show(false)}>
          <div className="stack">
            <small>
              Revision {d.revision} · {d.id}
            </small>
            <label>
              Name
              <input
                value={d.doc.name}
                onChange={(e) =>
                  change((x) => {
                    x.doc.name = e.target.value;
                  }, "name")
                }
              />
            </label>
            <div className="row wrap">
              <B
                onClick={async () => {
                  if (await save())
                    copy(d.doc, d.original, d.doc.name + " copy", d)
                      .then((p) => nav(p))
                      .catch(fail);
                }}
              >
                Save as new
              </B>
              {original && (
                <B
                  onClick={() => {
                    if (confirm("Restore this copy to the original design?")) {
                      change((x) => {
                        x.doc = { ...structuredClone(original), id: x.id };
                        x.links = {};
                        x.images = {};
                      });
                      set({ selected: "" });
                      show(false);
                    }
                  }}
                >
                  Restore original
                </B>
              )}
              <B
                onClick={async () => {
                  if (await save()) nav("/themes");
                }}
              >
                Manage themes
              </B>
            </div>
          </div>
          <Versions draft={d} close={() => show(false)} />
        </Modal>
      )}
    </>
  );
}
