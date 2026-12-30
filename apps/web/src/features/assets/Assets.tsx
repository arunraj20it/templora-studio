import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLiveQuery } from "dexie-react-hooks";
import { url } from "@arunraj.today/templora-core/schema";
import { uid } from "../../lib/catalog";
import { db } from "../../services/db";
import { B, Modal, fail } from "../../components/ui";
import { change, find } from "../../stores/editor";
import { useNavigate } from "react-router-dom";
type Asset = {
  id: string;
  name: string;
  alt: string;
  file?: Blob;
  url?: string;
};
export function LocalImage({ id, alt }: { id: string; alt: string }) {
  const item = useLiveQuery(() => db.assets.get(id), [id]),
    [src, set] = useState("");
  useEffect(() => {
    if (!item?.file) return;
    const object = URL.createObjectURL(item.file);
    set(object);
    return () => URL.revokeObjectURL(object);
  }, [item]);
  return src ? <img src={src} alt={alt} /> : <small>Local image</small>;
}
export function Assets({ select }: { select?: (a: Asset) => void }) {
  const items = useLiveQuery(() => db.assets.toArray()) ?? [],
    nav = useNavigate();
  const { register, handleSubmit, reset } = useForm<{
    name: string;
    alt: string;
    url: string;
    file: FileList;
  }>();
  async function add(data: {
    name: string;
    alt: string;
    url: string;
    file: FileList;
  }) {
    const file = data.file[0];
    if (!data.name.trim() || !data.alt.trim())
      return alert("Enter a name and alternative text.");
    if (file) {
      if (data.url) throw Error("Choose a file or URL.");
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      )
        throw Error("Use PNG, JPEG or WebP up to 5 MiB.");
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (
        !(
          {
            "image/png": bytes[0] === 137 && bytes[1] === 80,
            "image/jpeg": bytes[0] === 255 && bytes[1] === 216,
            "image/webp": String.fromCharCode(...bytes.slice(8)) === "WEBP",
          } as Record<string, boolean>
        )[file.type]
      )
        throw Error("Image type mismatch");
      const bitmap = await createImageBitmap(file);
      bitmap.close();
    }
    const asset = {
      name: data.name,
      alt: data.alt,
      id: uid(),
      file,
      url: file ? undefined : url.parse(data.url),
    };
    await db.assets.add(asset);
    reset();
    if (select) select(asset);
  }
  async function drop(id: string) {
    if (
      (await db.drafts.toArray()).some((d) =>
        Object.values(d.images ?? {}).includes(id),
      )
    )
      throw Error("Replace this image in drafts before deleting it.");
    if (confirm("Delete this asset?")) await db.assets.delete(id);
  }
  return (
    <div className="stack">
      {!select && <h1>Assets</h1>}
      <p>
        Local files are for editing only. Host images at public HTTPS URLs
        before exporting.
      </p>
      <form
        className="box stack"
        onSubmit={handleSubmit((d) => add(d).catch(fail))}
      >
        <div className="pair">
          <label>
            Name
            <input required {...register("name")} />
          </label>
          <label>
            Alternative text
            <input required {...register("alt")} />
          </label>
        </div>
        <label>
          Image URL
          <input placeholder="https://" {...register("url")} />
        </label>
        <label>
          Or upload PNG, JPEG or WebP up to 5 MiB
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            {...register("file")}
          />
        </label>
        <B variant="default">Add image</B>
      </form>
      <div className={select ? "stack" : "cards"}>
        {items.map((a) => (
          <div key={a.id} className="box stack">
            <div className="asset">
              {a.url ? (
                <img src={a.url} alt={a.alt} />
              ) : (
                <LocalImage id={a.id} alt={a.alt} />
              )}
            </div>
            <strong>{a.name}</strong>
            <small>{a.alt}</small>
            <div className="row wrap">
              {select ? (
                <B onClick={() => select(a)}>Insert</B>
              ) : (
                <B onClick={() => nav("/mine")}>Open designs</B>
              )}
              <B
                onClick={() => {
                  const name = prompt("Rename asset", a.name)?.trim();
                  if (name) db.assets.update(a.id, { name }).catch(fail);
                }}
              >
                Rename
              </B>
              <B onClick={() => drop(a.id).catch(fail)}>Delete</B>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Picker({ id }: { id: string }) {
  const [open, show] = useState(false);
  return (
    <>
      <B onClick={() => show(true)}>Upload or choose image</B>
      {open && (
        <Modal title="Choose image" close={() => show(false)}>
          <Assets
            select={(a) => {
              change((d) => {
                const b = find(d, id);
                if (!b || !("content" in b)) return;
                b.content = { type: "image", alt: a.alt, url: a.url ?? "" };
                if (a.file) (d.images ??= {})[id] = a.id;
                else delete d.images?.[id];
              });
              show(false);
            }}
          />
        </Modal>
      )}
    </>
  );
}
