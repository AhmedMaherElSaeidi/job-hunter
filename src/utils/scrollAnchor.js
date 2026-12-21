function scrollParentOf(el) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement || document.documentElement;
}

/**
 * Runs `change` (which may grow or shrink things above `el`) and then scrolls so that `el` is
 * on the screen exactly where it was before. Folding or unfolding a list then does not make the page jump.
 */
export function keepInPlace(el, change) {
  const before = el ? el.getBoundingClientRect().top : 0;
  change();
  if (!el) return;
  const shift = el.getBoundingClientRect().top - before;
  if (Math.abs(shift) > 0.5) scrollParentOf(el).scrollBy({ top: shift, behavior: "instant" });
}
