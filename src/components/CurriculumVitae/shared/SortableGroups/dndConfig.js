import { MeasuringStrategy, closestCenter, pointerWithin } from "@dnd-kit/core";

export const SORT_TRANSITION = { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
export const SORT_MEASURING = { droppable: { strategy: MeasuringStrategy.Always } };

/** Keeps vertical list drags locked to the Y axis so items never drift sideways. */
export const restrictToVerticalAxis = ({ transform }) => ({ ...transform, x: 0 });

/** Uses the pointer's actual position first (prevents jumping on tall vs short items), falling back to closestCenter for gaps & keyboard sorting. */
export const verticalCollision = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};
