/**
 * When a token's monthly quota comes back. Apify reports the end of the billing cycle
 * (`resetsAt`, an ISO date) with the quota, and the quota is full again from that moment.
 */

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

/** "Jan 1, 2027". */
export const formatResetDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/**
 * "in 13 days", "tomorrow", "in 5 hours", "within the hour".
 * Returns "" when there is no usable date, and "overdue" when the date has already passed.
 */
export function formatResetIn(iso, now = Date.now()) {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const left = time - now;
  if (left <= 0) return "overdue";
  if (left < HOUR) return "within the hour";
  if (left < DAY) {
    const hours = Math.round(left / HOUR);
    return `in ${hours} hour${hours === 1 ? "" : "s"}`;
  }
  // Whole calendar days in the viewer's time zone: 26 hours away is "tomorrow", not "in 2 days".
  const midnight = (ms) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(time) - midnight(now)) / DAY);
  return days <= 1 ? "tomorrow" : `in ${days} days`;
}

/**
 * One sentence for the UI, or "" when the date is unknown.
 * `soonest`: the date is the first of several tokens (used in the results warning), not one token's own.
 */
export function describeReset(iso, { soonest = false, now = Date.now() } = {}) {
  const when = formatResetIn(iso, now);
  if (!when) return "";
  if (when === "overdue") {
    return soonest
      ? "A token's quota should already be renewed: press Refresh quota in the search panel, then search again."
      : "It should already be renewed. Press Refresh quota to check.";
  }
  const date = formatResetDate(iso);
  return soonest ? `The soonest refresh is on ${date} (${when}).` : `Quota refreshes on ${date} (${when}).`;
}

/** Quota entries ({ state, leftUsd, resetsAt }) with nothing left. */
export const isOutOfQuota = (q) => q?.state === "ok" && q.leftUsd <= 0;

/** The soonest reset date among the tokens that are out of quota, or "". Takes { [tokenId]: quota }. */
export function earliestReset(quotaByToken = {}) {
  const dates = Object.values(quotaByToken)
    .filter((q) => isOutOfQuota(q) && q.resetsAt && !Number.isNaN(Date.parse(q.resetsAt)))
    .map((q) => q.resetsAt)
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return dates[0] || "";
}
