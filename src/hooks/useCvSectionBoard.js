import { useCallback, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { keepInPlace } from "../utils/scrollAnchor";
import { useToastStore } from "./useToastStore";

/**
 * Manages drag-to-reorder and collapse/expand state for CV section cards.
 * Folds all sections when a drag handle is pressed so reordering stays compact,
 * and keeps the pressed card anchored under the pointer.
 */
export function useCvSectionBoard({ order, visibleKeys, setOrder }) {
  const [folded, setFolded] = useState(() => new Set());
  const [dragging, setDragging] = useState(false);
  const [lockedHeight, setLockedHeight] = useState(null);
  const listRef = useRef(null);
  const dragStarted = useRef(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const toggleFold = useCallback((key) => {
    setFolded((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  const collapseAll = () => {
    setFolded(new Set(visibleKeys));
    const root = listRef.current?.closest(".cv-blocks") || listRef.current;
    const editingCards = root ? [...root.querySelectorAll(".cv-card.is-editing")] : [];
    if (editingCards.length > 0) {
      const names = editingCards
        .map((el) => el.querySelector(".cv-card-title h3")?.textContent?.trim())
        .filter(Boolean);
      const label = names.length === 1
        ? `${names[0]} is in edit mode and stays open.`
        : `${names.length} sections are in edit mode (${names.join(", ")}) and stay open.`;
      useToastStore.getState().show({
        tone: "warn",
        title: "Section in edit mode",
        message: `${label} Save or cancel changes before collapsing it.`,
      });
    }
  };
  const expandAll = () => setFolded(new Set());

  const cardOf = (key) => listRef.current?.querySelector(`[data-cv-key="${CSS.escape(key)}"]`);

  const unfoldAll = (card, reorder) =>
    keepInPlace(card, () =>
      flushSync(() => {
        reorder?.();
        setDragging(false);
        setLockedHeight(null);
      })
    );

  const foldAll = (event, card) => {
    if (dragging || !event.isPrimary || event.button !== 0 || !listRef.current) return;
    dragStarted.current = false;
    const height = listRef.current.offsetHeight;
    keepInPlace(card, () =>
      flushSync(() => {
        setLockedHeight(height);
        setDragging(true);
      })
    );
    const release = () => {
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      if (!dragStarted.current) unfoldAll(card);
    };
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
  };

  const handleDragStart = () => {
    dragStarted.current = true;
  };

  const handleDragCancel = ({ active }) => unfoldAll(cardOf(active.id));

  const handleDragEnd = ({ active, over }) => {
    let reorder;
    if (over && active.id !== over.id) {
      const moved = arrayMove(visibleKeys, visibleKeys.indexOf(active.id), visibleKeys.indexOf(over.id));
      let next = 0;
      reorder = () => setOrder(order.map((k) => (visibleKeys.includes(k) ? moved[next++] : k)));
    }
    if (dragging) unfoldAll(cardOf(active.id), reorder);
    else reorder?.();
  };

  return {
    listRef,
    sensors,
    folded,
    dragging,
    lockedHeight,
    toggleFold,
    collapseAll,
    expandAll,
    foldAll,
    handleDragStart,
    handleDragCancel,
    handleDragEnd,
  };
}
