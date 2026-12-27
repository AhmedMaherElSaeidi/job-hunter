/** Keeps vertical list drags locked to the Y axis so items never drift sideways. */
export const restrictToVerticalAxis = ({ transform }) => ({ ...transform, x: 0 });
