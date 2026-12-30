import { useState } from "react";
import { change, useEditor } from "../../stores/editor";
import { B } from "../../components/ui";
import { Field } from "./Properties";
import { dataSchema } from "@arunraj.today/templora-core/schema";
export function Variables() {
  const d = useEditor((s) => s.draft!.doc),
    [name, set] = useState("");
  return (
    <aside className="stack">
      <h2>Preview data</h2>
      <p>Examples are used in previews and exports.</p>
      {Object.entries(d.variables).map(([k, v]) => (
        <div key={k} className="box stack">
          <strong>{"{{" + k + "}}"}</strong>
          {(["label", "default", "example"] as const).map((key) => (
            <Field
              key={key}
              name={key}
              value={v[key] ?? ""}
              on={(s) =>
                change((x) => {
                  x.doc.variables[k]![key] = s || undefined;
                }, k + key)
              }
            />
          ))}
          <label className="row">
            <input
              type="checkbox"
              checked={v.required}
              onChange={(e) =>
                change((x) => {
                  x.doc.variables[k]!.required = e.target.checked;
                })
              }
            />
            Required
          </label>
          <B
            size="sm"
            disabled={JSON.stringify([d.subject, d.blocks]).includes(
              "{{" + k + "}}",
            )}
            onClick={() =>
              change((x) => {
                delete x.doc.variables[k];
              })
            }
          >
            Remove
          </B>
        </div>
      ))}
      <Field name="New variable" value={name} on={set} />
      <B
        disabled={
          !dataSchema.safeParse({ [name]: "" }).success || name in d.variables
        }
        onClick={() => {
          change((x) => {
            x.doc.variables[name] = { required: false };
          });
          set("");
        }}
      >
        Add variable
      </B>
    </aside>
  );
}
