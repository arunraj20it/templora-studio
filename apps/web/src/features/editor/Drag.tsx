import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensors,
  useSensor,
  pointerWithin,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useState, type ReactNode } from "react";
import { clone, find, get, insert } from "../../stores/editor";
import { make } from "../components/library";
export function Tile({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: "add/" + name,
  });
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => insert(make(name))}
    >
      {children}
      {name}
    </button>
  );
}
export function Slot({
  before = "",
  column = "",
}: {
  before?: string;
  column?: string;
}) {
  const { setNodeRef, isOver, active } = useDroppable({
    id: "slot/" + column + "/" + before,
  });
  return (
    <div className="slot">
      <div
        ref={setNodeRef}
        className={(active ? "dragging " : "") + (isOver ? "over" : "")}
      />
    </div>
  );
}
export function Drag({ children }: { children: ReactNode }) {
  const [label, show] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  function end({ active, over }: DragEndEvent) {
    show("");
    if (!over) return;
    const [, column, before] = String(over.id).split("/");
    const id = String(active.id),
      adding = id.startsWith("add/");
    if (active.data.current?.saved) {
      const item = active.data.current.saved;
      insert(
        clone(item.block),
        before,
        column,
        false,
        active.data.current.linked ? item.id : undefined,
      );
      return;
    }
    const block = adding ? make(id.slice(4)) : find(get().draft!, id);
    if (block) insert(block, before, column, !adding);
  }
  return (
    <DndContext
      collisionDetection={pointerWithin}
      sensors={sensors}
      onDragStart={({ active }) =>
        show(
          String(active.id).startsWith("add/")
            ? String(active.id).slice(4)
            : "Move block",
        )
      }
      onDragCancel={() => show("")}
      onDragEnd={end}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {label && <span className="btn primary">{label}</span>}
      </DragOverlay>
    </DndContext>
  );
}
