import { useState } from "react";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "../../../Icon/Icon";
import { SORT_MEASURING, SORT_TRANSITION, restrictToVerticalAxis, verticalCollision } from "./dndConfig";

function Row({ id, label, canDrag, isSorting, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: !canDrag,
    transition: SORT_TRANSITION,
  });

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
      className={`cv-sort-row${isDragging ? " is-dragging" : ""}${isSorting ? " is-sorting" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {children(handle)}
    </div>
  );
}

/**
 * A list whose rows can be dragged into another order (experience, education, skills, projects, certificates, etc.).
 * Renders a floating DragOverlay and dashed drop placeholder so reordering tall or compact items stays smooth and clear.
 */
export default function SortableGroups({ items, onReorder, label = "group", getId, children }) {
  const [activeId, setActiveId] = useState(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map((item, i) => (getId ? getId(item, i) : `row-${i}`));
  const canDrag = items.length > 1;
  const activeIndex = activeId != null ? ids.indexOf(activeId) : -1;
  const isSorting = activeIndex >= 0;

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={verticalCollision}
      modifiers={[restrictToVerticalAxis]}
      measuring={SORT_MEASURING}
      onDragStart={({ active }) => setActiveId(active.id)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((item, i) => (
          <Row key={ids[i]} id={ids[i]} label={`${label} ${i + 1}`} canDrag={canDrag} isSorting={isSorting}>
            {(handle) => children(item, i, handle)}
          </Row>
        ))}
      </SortableContext>
      <DragOverlay modifiers={[restrictToVerticalAxis]} dropAnimation={null}>
        {isSorting && (
          <div className="cv-sort-overlay">
            {children(items[activeIndex], activeIndex, (
              <span className="cv-drag-handle sm is-grabbing" aria-hidden="true">
                <Icon name="grip" />
              </span>
            ))}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
