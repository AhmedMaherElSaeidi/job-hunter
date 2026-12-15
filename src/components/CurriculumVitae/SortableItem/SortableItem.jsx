import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "../../Icon/Icon";

/** Makes a CV card draggable (translate only, so cards of different heights are never stretched while dragging). `children` receives the drag handle to place inside the card header. */
export default function SortableItem({ id, label, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="cv-drag-handle"
      aria-label={`Drag to reorder ${label}`}
      title="Drag to reorder"
      {...attributes}
      {...listeners}
    >
      <Icon name="grip" />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      className={`cv-sortable${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {children(handle)}
    </div>
  );
}
