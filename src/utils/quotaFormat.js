const DAY_MS = 86_400_000;

/** "Resets Jan 1 (in 12 days)" from the ISO date a provider reports, or "" when there is none or it cannot be read. */
export function resetText(iso, now = Date.now()) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  const when = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const days = Math.ceil((date.getTime() - now) / DAY_MS);
  if (days < 0) return `Resets ${when}`; // the date has passed, so the quota reading is probably stale
  return `Resets ${when} (${days <= 1 ? "within a day" : `in ${days} days`})`;
}

/** Compact "Resets Jan 1" label for tight layouts like token cards. */
export function shortResetText(iso) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  const when = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `Resets ${when}`;
}
