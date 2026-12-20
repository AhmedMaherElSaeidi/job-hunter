// Where the guided tour puts its card. Pure maths, so it can be checked without a browser.

export const TOUR_PAD = 8; // space between the highlighted element and the edge of its highlight
const GAP = 14; // space between the highlight and the card
const EDGE = 12; // closest the card may get to the screen edge
const NARROW = 640; // below this width the card always sits at the bottom

const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

/**
 * Position of the card as { left, top }.
 * rect: the highlighted element { x, y, w, h } in screen coordinates, or null to centre the card.
 * card: the card's size { w, h }. view: the screen size { w, h }.
 * The card goes below the highlight if it fits, else above, else to the right or left, else it is pinned to the bottom.
 */
export function placeCard(rect, card, view) {
  const maxLeft = Math.max(EDGE, view.w - card.w - EDGE);
  const maxTop = Math.max(EDGE, view.h - card.h - EDGE);
  const centred = { left: clamp((view.w - card.w) / 2, EDGE, maxLeft), top: clamp((view.h - card.h) / 2, EDGE, maxTop) };
  if (!rect) return centred;

  const pinned = { left: centred.left, top: maxTop };
  if (view.w < NARROW) return pinned;

  const box = { x: rect.x - TOUR_PAD, y: rect.y - TOUR_PAD, w: rect.w + TOUR_PAD * 2, h: rect.h + TOUR_PAD * 2 };
  const room = {
    below: view.h - (box.y + box.h) - GAP - EDGE,
    above: box.y - GAP - EDGE,
    right: view.w - (box.x + box.w) - GAP - EDGE,
    left: box.x - GAP - EDGE,
  };
  const midX = box.x + box.w / 2 - card.w / 2;
  const midY = box.y + box.h / 2 - card.h / 2;

  let pos = pinned;
  if (room.below >= card.h) pos = { left: midX, top: box.y + box.h + GAP };
  else if (room.above >= card.h) pos = { left: midX, top: box.y - GAP - card.h };
  else if (room.right >= card.w) pos = { left: box.x + box.w + GAP, top: midY };
  else if (room.left >= card.w) pos = { left: box.x - GAP - card.w, top: midY };

  return { left: clamp(pos.left, EDGE, maxLeft), top: clamp(pos.top, EDGE, maxTop) };
}
