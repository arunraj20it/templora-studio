import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../services/db";
import { B, fail } from "../../components/ui";
import { uid, type Draft } from "../../lib/catalog";
import { change, set } from "../../stores/editor";
import { save } from "../../hooks/persistence";
export function Versions({
  draft,
  close,
}: {
  draft: Draft;
  close: () => void;
}) {
  const versions =
    useLiveQuery(
      () => db.versions.where("owner").equals(draft.id).reverse().toArray(),
      [draft.id],
    ) ?? [];
  return (
    <div className="stack">
      <h3>Version history</h3>
      <small>
        The last 20 saved revisions. Restore creates an undoable change and
        detaches restored blocks.
      </small>
      {!versions.length && <p>No earlier versions yet.</p>}
      {versions
        .sort((a, b) => b.snapshot.revision - a.snapshot.revision)
        .map(({ key, snapshot, theme }) => (
          <div className="row spread" key={key}>
            <span>
              #{snapshot.revision} · {snapshot.doc.name}
              <small>{new Date(snapshot.updated).toLocaleString()}</small>
            </span>
            <B
              size="sm"
              onClick={async () => {
                try {
                  if (
                    !confirm("Restore this earlier version?") ||
                    !(await save())
                  )
                    return;
                  const p = theme?.id && (await db.themes.get(theme.id));
                  const id =
                    theme && p && JSON.stringify(p) !== JSON.stringify(theme)
                      ? uid()
                      : snapshot.doc.theme;
                  if (theme && theme.id !== id)
                    await db.themes.add({ ...theme, id });
                  else if (theme && !p) await db.themes.put(theme);
                  change((d) => {
                    d.doc = { ...snapshot.doc, theme: id };
                    d.images = snapshot.images;
                    d.links = {};
                  });
                  set({ selected: "" });
                  close();
                } catch (e) {
                  fail(e);
                }
              }}
            >
              Restore
            </B>
          </div>
        ))}
    </div>
  );
}
