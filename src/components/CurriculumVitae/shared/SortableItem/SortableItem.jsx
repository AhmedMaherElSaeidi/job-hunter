import { useMemo, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "../../../Icon/Icon";
import { SectionCollapseContext } from "../SectionCard/SectionCollapseContext";

/**
 * Makes a CV card draggable (translate only, so cards of different heights are never stretched while dragging).
 * `children` receives the drag handle to place inside the card header.
 *   collapsed / dragging / onToggle   the fold state of the card (see SectionCollapseContext)
 *   onGripDown(event, element)        called the moment the handle is pressed, before the drag starts
 */
export default function SortableItem({ id, label, customTitle = "", collapsed = false, dragging = false, onToggle, onGripDown, onRename, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const root = useRef(null);
  const fold = useMemo(
    () => ({ collapsed, dragging, toggle: onToggle, customTitle, onRename }),
    [collapsed, dragging, onToggle, customTitle, onRename],
  );

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="cv-drag-handle"
      aria-label={`Drag to reorder ${label}`}
      title="Drag to reorder"
      {...attributes}
      {...listeners}
      onPointerDown={(e) => {
        onGripDown?.(e, root.current);
        listeners?.onPointerDown?.(e);
      }}
    >
      <Icon name="grip" />
    </button>
  );

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        root.current = node;
      }}
      data-cv-key={id}
      className={`cv-sortable${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <SectionCollapseContext.Provider value={fold}>{children(handle)}</SectionCollapseContext.Provider>
    </div>
  );
}
