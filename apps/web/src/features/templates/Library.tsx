import { looks, restyle } from "../editor/looks";
import { Manage } from "./Manage";
import { TestMail } from "../mail/Mail";
import { exportCollection } from "../../services/project";
import { Import } from "./Transfer";
import { Preview } from "../preview/Preview";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import {
  Plus,
  Search,
  ArrowRight,
  Copy,
  Trash2,
  Eye,
  PenLine,
  FolderOpen,
  PanelsTopLeft,
  Palette,
  Layers,
} from "lucide-react";
import { db, copy } from "../../services/db";
import {
  builtins,
  topicFor,
  categories,
  presets,
  blank,
  search,
} from "../../lib/catalog";
import { B, Icon, Modal, fail } from "../../components/ui";
import type { Design as Template } from "@arunraj.today/templora-core/design";
import { Thumb } from "./Thumb";
import { artDirection } from "@arunraj.today/templora-templates";
const layouts = Array.from(
  new Set(Object.values(artDirection).map(([layout]) => layout)),
).sort();
const pageSize = 18;
export function Library({ page }: { page: string }) {
  const [look, pickLook] = useState(-1);
  const [layout, setLayout] = useState("");
  const [topic, setTopic] = useState(""),
    [offset, setOffset] = useState(0);
  const nav = useNavigate(),
    [q, setQ] = useState(""),
    [cat, setCat] = useState(""),
    [preview, show] = useState<Template>(),
    [used, sort] = useState(false);
  const [favorite, fav] = useState(false),
    [collection, group] = useState(""),
    [label, filter] = useState("");
  const preferred = useLiveQuery(() => db.prefs.get("theme"))?.value;
  const themes = useLiveQuery(() => db.themes.toArray()) ?? [];
  const drafts = useLiveQuery(() =>
      db.drafts.orderBy("updated").reverse().toArray(),
    ),
    count = useLiveQuery(() => db.themes.count()) ?? 0;
  if (!drafts) return <p>Loading workspace…</p>;
  const home = page === "home",
    mine = page === "mine";
  const browsing = !home && !mine;
  const topics = browsing
    ? Array.from(
        new Set(
          builtins
            .filter((t) => !cat || t.category === cat)
            .map((t) => topicFor(t.id)),
        ),
      ).sort()
    : [];
  const list = search(
    home
      ? ["otp-verification", "welcome-note", "order-confirmation"].map((id) =>
          builtins.find((t) => t.id === id)!,
        )
      : mine
        ? drafts
            .filter(
              (d) =>
                (!favorite || d.favorite) &&
                (!collection || d.collection === collection) &&
                (!label || label === d.customCategory),
            )
            .map((d) => d.doc)
        : builtins.filter(
            (t) =>
              (!topic || topicFor(t.id) === topic) &&
              (!layout || artDirection[t.id]?.[0] === layout),
          ),
    q,
    cat,
  );
  function edit(t: Template, duplicate = false) {
    const draft = drafts?.find((d) => d.id === t.id);
    if (draft && !duplicate) return nav("/edit/" + t.id);
    copy(
      t,
      draft
        ? draft.original
        : builtins.some((source) => source.id === t.id)
          ? t.id
          : undefined,
      t.name + (duplicate ? " copy" : ""),
      draft,
    )
      .then((path) => nav(path))
      .catch(fail);
  }
  return (
    <>
      <div className="row spread wrap title">
        <div>
          <h1>{home ? "Dashboard" : mine ? "My templates" : "Templates"}</h1>
          <p>
            {home
              ? "Create and manage your transactional emails."
              : mine
                ? "Your drafts and saved email designs."
                : "Choose a starting point and customize it for your brand."}
          </p>
        </div>
        <div className="row">
          <Import />
          <B
            variant="default"
            onClick={() =>
              edit({
                ...blank(),
                theme:
                  [...presets, ...themes].find((t) => t.id === preferred)?.id ??
                  "harbor",
              })
            }
          >
            <Plus />
            New email
          </B>
        </div>
      </div>
      {home ? (
        <>
          <div className="stats">
            {[Layers, PanelsTopLeft, FolderOpen, Palette].map((I, i) => (
              <Link
                key={i}
                to={["/templates", "/templates", "/mine", "/themes"][i]!}
              >
                <span>
                  <I />
                </span>
                <div>
                  <p>
                    {
                      [
                        "Total templates",
                        "Built-in templates",
                        "My templates",
                        "Saved themes",
                      ][i]
                    }
                  </p>
                  <b>
                    {
                      [
                        builtins.length + drafts.length,
                        builtins.length,
                        drafts.length,
                        count + presets.length,
                      ][i]
                    }
                  </b>
                </div>
              </Link>
            ))}
          </div>
          <div className="row spread sectionTitle">
            <h2>Start with a template</h2>
            <Link className="accent row" to="/templates">
              Browse all <ArrowRight />
            </Link>
          </div>
        </>
      ) : (
        <div className="row wrap filters">
          {browsing && (
            <select
              aria-label="Design variation"
              value={look}
              onChange={(e) => pickLook(Number(e.target.value))}
            >
              <option value={-1}>Original designs</option>
              {looks.map((item, i) => (
                <option key={item.name} value={i}>
                  {item.name}
                </option>
              ))}
            </select>
          )}
          <label className="search">
            <Search />
            <input
              aria-label="Search templates"
              placeholder="Search templates…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setOffset(0);
              }}
            />
          </label>
          <select
            aria-label="Category"
            value={cat}
            onChange={(e) => {
              setCat(e.target.value);
              setTopic("");
              setOffset(0);
            }}
          >
            <option value="">All categories</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {browsing && (
            <select
              aria-label="Topic"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
          {browsing && (
            <select
              aria-label="Design layout"
              value={layout}
              onChange={(e) => {
                setLayout(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All layouts</option>
              {layouts.map((k) => (
                <option key={k} value={k}>
                  {k[0]!.toUpperCase() + k.slice(1)}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {mine && (
        <div className="row wrap mb-4">
          <B
            variant={favorite ? "default" : "outline"}
            onClick={() => fav(!favorite)}
          >
            Favorites
          </B>
          <select
            aria-label="Custom categories"
            value={label}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All custom categories</option>
            {Array.from(new Set(drafts.map((d) => d.customCategory)))
              .filter(Boolean)
              .map((k) => (
                <option key={k}>{k}</option>
              ))}
          </select>
          <select
            aria-label="Collections"
            value={collection}
            onChange={(e) => group(e.target.value)}
          >
            <option value="">All collections</option>
            {Array.from(new Set(drafts.map((d) => d.collection)))
              .filter(Boolean)
              .map((k) => (
                <option key={k}>{k}</option>
              ))}
          </select>
          <B
            disabled={!list.length}
            onClick={() =>
              exportCollection(
                collection || "My templates",
                drafts.filter((d) => list.includes(d.doc)),
              ).catch(fail)
            }
          >
            Export collection ({list.length})
          </B>
        </div>
      )}
      {browsing && list.length > 0 && (
        <div className="row spread wrap mb-4">
          <small role="status">
            {offset + 1}–{Math.min(offset + pageSize, list.length)} of{" "}
            {list.length} templates
          </small>
          {list.length > pageSize && (
            <div className="row">
              <B
                size="sm"
                disabled={!offset}
                onClick={() => setOffset(offset - pageSize)}
              >
                Previous
              </B>
              <B
                size="sm"
                disabled={offset + pageSize >= list.length}
                onClick={() => setOffset(offset + pageSize)}
              >
                Next
              </B>
            </div>
          )}
        </div>
      )}
      <div className="cards">
        {(browsing
          ? list.slice(offset, offset + pageSize).map((source) => {
              if (look < 0) return source;
              const copy = structuredClone(source);
              restyle(copy, look);
              return copy;
            })
          : list
        ).map((t) => (
          <article key={t.id}>
            <button
              className="w-full text-left"
              aria-label={"Edit " + t.name}
              onClick={() => edit(t)}
            >
              <Thumb t={t} themes={themes} />
            </button>
            <section>
              <div className="row spread">
                <h3>{t.name}</h3>
                <span className={"badge " + t.category}>
                  {categories[t.category]}
                </span>
              </div>
              {!home && (
                <>
                  <p>{t.description}</p>
                  <small>
                    {mine
                      ? new Date(
                          drafts.find((d) => d.id === t.id)!.updated,
                        ).toLocaleString()
                      : [
                          topicFor(t.id),
                          artDirection[t.id]?.[0].replace(/^./, (s) =>
                            s.toUpperCase(),
                          ),
                          presets.find((p) => p.id === t.theme)?.name,
                        ].join(" · ")}
                  </small>
                </>
              )}
              {mine && <Manage draft={drafts.find((d) => d.id === t.id)!} />}
              <div className="row actions">
                <B size="sm" onClick={() => edit(t)}>
                  <PenLine />
                  {mine ? "Edit" : "Use template"}
                </B>
                <Icon title="Preview" onClick={() => show(t)}>
                  <Eye />
                </Icon>
                <Icon title="Duplicate" onClick={() => edit(t, true)}>
                  <Copy />
                </Icon>
                {mine && (
                  <Icon
                    title="Delete"
                    onClick={() => {
                      if (confirm("Delete " + t.name + "?"))
                        db.transaction(
                          "rw",
                          db.drafts,
                          db.versions,
                          async () => {
                            await db.drafts.delete(t.id);
                            await db.versions
                              .where("owner")
                              .equals(t.id)
                              .delete();
                          },
                        ).catch(fail);
                    }}
                  >
                    <Trash2 />
                  </Icon>
                )}
              </div>
            </section>
          </article>
        ))}
      </div>
      {!list.length && (
        <div className="empty">
          No templates found. Create an email or change your filters.
        </div>
      )}
      {home && (
        <>
          <div className="row spread sectionTitle">
            <h2>Recent activity</h2>
            <select
              aria-label="Sort recent templates"
              value={+used}
              onChange={(e) => sort(!!+e.target.value)}
            >
              <option value="0">Recently edited</option>
              <option value="1">Recently used</option>
            </select>
          </div>
          {!drafts.length ? (
            <div className="empty">
              <FolderOpen />
              Your recent emails will appear here.
            </div>
          ) : (
            [...drafts]
              .sort((a, b) => (used ? b.used - a.used : b.updated - a.updated))
              .slice(0, 5)
              .map((d) => (
                <Link
                  className="recent row spread"
                  to={"/edit/" + d.id}
                  key={d.id}
                >
                  {d.doc.name}
                  <small>
                    {new Date(used ? d.used : d.updated).toLocaleString()}
                  </small>
                </Link>
              ))
          )}
        </>
      )}
      {preview && (
        <Modal title={preview.name} close={() => show(undefined)}>
          <Preview
            doc={preview}
            p={
              [...presets, ...themes].find((p) => p.id === preview.theme) ??
              presets[0]!
            }
          />
          <div className="row wrap">
            <B onClick={() => edit(preview)}>Edit</B>
            <TestMail
              doc={preview}
              p={
                [...presets, ...themes].find((p) => p.id === preview.theme) ??
                presets[0]!
              }
              localImages={
                !!Object.keys(
                  drafts.find((d) => d.id === preview.id)?.images ?? {},
                ).length
              }
            />
          </div>
        </Modal>
      )}
    </>
  );
}
