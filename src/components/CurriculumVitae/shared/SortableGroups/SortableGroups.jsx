import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "../../../Icon/Icon";
import { restrictToVerticalAxis } from "./dndConfig";

const ROW_IDS = new WeakMap();
let nextRowUid = 0;

/** Keeps a stable id on each object across reorders so React and dnd-kit never swap DOM nodes on drop. */
function stableRowId(item, index) {
  if (item && typeof item === "object") {
    let id = ROW_IDS.get(item);
    if (!id) {
      id = `sg-${++nextRowUid}`;
      ROW_IDS.set(item, id);
    }
    return id;
  }
  return `row-${index}`;
}

function Row({ id, label, canDrag, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !canDrag });

  const handle = canDrag ? (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="cv-drag-handle sm"
      aria-label={`Drag to reorder ${label}`}
      title="Drag to reorder"
      {...attributes}
      {...listeners}
    >
      <Icon name="grip" />
    </button>
  ) : null;

  return (
    <div
      ref={setNodeRef}
      className={`cv-sort-row${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {children(handle)}
    </div>
  );
}

/**
 * A list whose rows can be dragged into another order (experience, education, skills, projects, certificates, etc.).
 * Uses the same direct-translate sorting model as ProviderSettings token reordering so dragging stays smooth with zero flicker.
 */
export default function SortableGroups({ items, onReorder, label = "group", getId, children }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map((item, i) => (getId ? getId(item, i) : stableRowId(item, i)));
  const canDrag = items.length > 1;

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((item, i) => (
          <Row key={ids[i]} id={ids[i]} label={`${label} ${i + 1}`} canDrag={canDrag}>
            {(handle) => children(item, i, handle)}
          </Row>
        ))}
      </SortableContext>
    </DndContext>
  );
}
