import { useState } from "react";
import { Star, Folder } from "lucide-react";
import { Icon, B, Modal, fail } from "../../components/ui";
import { db } from "../../services/db";
import type { Draft } from "../../lib/catalog";
export function Manage({ draft }: { draft: Draft }) {
  const [open, show] = useState(false),
    [category, tag] = useState(draft.customCategory ?? ""),
    [collection, group] = useState(draft.collection ?? "");
  return (
    <div className="row wrap">
      <Icon
        title={draft.favorite ? "Remove favorite" : "Favorite"}
        active={draft.favorite}
        onClick={() =>
          db.drafts.update(draft.id, { favorite: !draft.favorite }).catch(fail)
        }
      >
        <Star fill={draft.favorite ? "currentColor" : "none"} />
      </Icon>
      <B size="sm" variant="ghost" onClick={() => show(true)}>
        <Folder />
        Organize
      </B>
      <small>
        {[draft.customCategory, draft.collection].filter(Boolean).join(" · ")}
      </small>
      {open && (
        <Modal title="Organize template" close={() => show(false)}>
          <label>
            Custom category
            <input
              maxLength={80}
              value={category}
              onChange={(e) => tag(e.target.value)}
            />
          </label>
          <label>
            Collection
            <input
              maxLength={80}
              value={collection}
              onChange={(e) => group(e.target.value)}
            />
          </label>
          <p>
            Use the same collection name to group designs. Clear either field to
            remove its label.
          </p>
          <B
            onClick={() =>
              db.drafts
                .update(draft.id, {
                  customCategory: category.trim() || undefined,
                  collection: collection.trim() || undefined,
                })
                .then(() => show(false))
                .catch(fail)
            }
          >
            Save labels
          </B>
        </Modal>
      )}
    </div>
  );
}
