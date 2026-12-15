import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import SectionCard from '../SectionCard/SectionCard';

/** A SectionCard that can be dragged by its ⠿ handle. `id` is the section key. */
export default function SortableSection({ id, title, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="section-card__handle"
      aria-label={`Drag to reorder ${title}`}
      {...attributes}
      {...listeners}
    >
      ⠿
    </button>
  );

  return (
    <SectionCard
      title={title}
      handle={handle}
      innerRef={setNodeRef}
      isDragging={isDragging}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {children}
    </SectionCard>
  );
}
