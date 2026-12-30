import { useDraggable } from "@dnd-kit/core";
import { archive } from "../../hooks/persistence";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { type NodeBlock, designSchema } from "@arunraj.today/templora-core/design";
import { uid, type Draft } from "../../lib/catalog";
import { db } from "../../services/db";
import { B, fail } from "../../components/ui";
import {
  all,
  change,
  clone,
  get,
  insert,
  useEditor,
  load,
} from "../../stores/editor";
export function Components() {
  const saved = useLiveQuery(() => db.components.toArray()) ?? [];
  async function drop(id: string) {
    if (!confirm("Delete this reusable component and detach its copies?"))
      return;
    await db.transaction("rw", db.components, db.drafts, async () => {
      await db.components.delete(id);
      await db.drafts.toCollection().modify((d) => {
        for (const [k, v] of Object.entries(d.links ?? {}))
          if (v === id) delete d.links![k];
      });
    });
  }
  return (
    <>
      <h1>Components</h1>
      <p>
        Save blocks from the properties panel and reuse them across designs.
      </p>
      <div className="cards mt-6">
        {saved.map((c) => (
          <div className="box stack" key={c.id}>
            <h3>{c.name}</h3>
            <p>{"content" in c.block ? c.block.content.type : "Layout"}</p>
            <B onClick={() => drop(c.id).catch(fail)}>Delete</B>
          </div>
        ))}
      </div>
      {!saved.length && (
        <div className="empty">
          <Link className="accent" to="/templates">
            Choose a template to create your first component
          </Link>
        </div>
      )}
    </>
  );
}
function Reuse({
  item,
  linked,
}: {
  item: { id: string; name: string; block: NodeBlock };
  linked: boolean;
}) {
  const drag = useDraggable({
    id: "saved/" + item.id + "/" + linked,
    data: { saved: item, linked },
  });
  return (
    <button
      className="btn outlineBtn small"
      style={{ touchAction: "none" }}
      ref={drag.setNodeRef}
      {...drag.attributes}
      {...drag.listeners}
      onClick={() =>
        insert(clone(item.block), "", "", false, linked ? item.id : undefined)
      }
    >
      {linked ? "Linked" : "Copy"}
    </button>
  );
}
export function Saved({ q }: { q: string }) {
  const items = useLiveQuery(() => db.components.toArray()) ?? [];
  return (
    <>
      {items
        .filter((i) => i.name.toLowerCase().includes(q.toLowerCase()))
        .map((c) => (
          <div className="mt-4" key={c.id}>
            <strong>{c.name}</strong>
            <div className="row">
              <Reuse item={c} linked />
              <Reuse item={c} linked={false} />
            </div>
          </div>
        ))}
    </>
  );
}
export function propagate(d: Draft, id: string, b: NodeBlock) {
  for (const node of all(d))
    if (d.links?.[node.id] === id) {
      const fresh = clone(b);
      fresh.id = node.id;
      Object.assign(node, fresh, {
        style: fresh.style,
        links: fresh.links,
        expiry: fresh.expiry,
        href: fresh.href,
      });
    }
}
export function Sharing({ block }: { block: NodeBlock }) {
  const link = useEditor((s) => s.draft?.links?.[block.id]);
  async function save() {
    const name = prompt("Reusable component name")?.trim();
    if (!name) return;
    const d = get().draft!;
    const nodes = "columns" in block ? block.columns.flat() : [block];
    if (nodes.some((n) => d.images?.[n.id]))
      throw Error("Use a public HTTPS URL before sharing an image.");
    const id = uid();
    await db.components.add({ id, name, block });
    change((d) => {
      (d.links ??= {})[block.id] = id;
    });
  }
  async function update() {
    if (
      !link ||
      !confirm(
        "Replace all linked copies in this browser? This also saves your design and clears its undo history.",
      )
    )
      return;
    const current = structuredClone(get().draft!);
    await db.transaction(
      "rw",
      db.drafts,
      db.components,
      db.versions,
      db.themes,
      async () => {
        const saved = await db.components.get(link);
        if (!saved) throw Error("Component no longer exists");
        await db.components.put({ ...saved, block });
        const drafts = (await db.drafts.toArray()).filter(
          (d) => d.id !== current.id,
        );
        for (const d of [...drafts, current])
          if (Object.values(d.links ?? {}).includes(link)) {
            const prior = await db.drafts.get(d.id);
            if (prior) await archive(prior);
            propagate(d, link, block);
            designSchema.parse(d.doc);
            d.revision++;
            d.updated = Date.now();
            await db.drafts.put(d);
          }
      },
    );
    load(current);
  }
  return (
    <>
      <h4>Reusable component</h4>
      {link ? (
        <>
          <B onClick={() => update().catch(fail)}>Update linked copies</B>
          <B
            onClick={() =>
              change((d) => {
                delete d.links?.[block.id];
              })
            }
          >
            Detach
          </B>
        </>
      ) : (
        <B onClick={() => save().catch(fail)}>Save component</B>
      )}
    </>
  );
}
