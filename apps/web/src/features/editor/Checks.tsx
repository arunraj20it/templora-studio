import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ListChecks } from "lucide-react";
import { type Palette } from "@arunraj.today/templora-core/design";
import { Icon, Modal, B } from "../../components/ui";
import { db } from "../../services/db";
import { set, useEditor } from "../../stores/editor";
import { inspect } from "../../services/checks";
export function Checks({
  p,
  inspectBlock,
}: {
  p: Palette;
  inspectBlock: () => void;
}) {
  const [active, show] = useState(false),
    d = useEditor((s) => s.draft!);
  const files = useLiveQuery(
    () => (active ? db.assets.toArray() : []),
    [active],
  );
  const issues = active ? inspect(d, p, files ?? []) : [];
  return (
    <>
      <Icon title="Check design" onClick={() => show(true)}>
        <ListChecks />
      </Icon>
      {active && (
        <Modal title="Design checks" close={() => show(false)}>
          <p>
            Structural checks only. External addresses are checked for valid
            syntax without contacting hosts. Test actual inboxes separately.
          </p>
          {!issues.length && <strong>No issues found.</strong>}
          {issues.map(({ message, id }, i) => (
            <div className="row spread" key={i}>
              <span className="break-all">{message}</span>
              {id && (
                <B
                  size="sm"
                  onClick={() => {
                    set({ selected: id, mode: "Edit" });
                    inspectBlock();
                    show(false);
                  }}
                >
                  Inspect
                </B>
              )}
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
