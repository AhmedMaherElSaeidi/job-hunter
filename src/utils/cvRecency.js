import { parseDateToken } from "./dateFormat.js";

/**
 * Putting the entries of a CV section (jobs, studies, projects, certificates) in order of recency.
 *   - an entry is placed by the END of its dates: "Jan 2020 – Mar 2023" by Mar 2023, "2019" by 2019
 *   - "Present", "Current" and the like are the most recent of all
 *   - the finest detail both dates have is what counts: day, else month, else year
 *   - entries that end on the same date go by their start date, then by the order they already had
 *   - entries with no readable date are left out of the sorting and come after the dated ones, in their own order
 */

const PRESENT = /\b(?:present|current|currently|now|ongoing|today)\b/i;
const SPLIT = /\s*(?:-|–|—)\s*|\s+to\s+/i;
const ISO_ONLY = /^(?:19|20)\d{2}-\d{2}(?:-\d{2})?$/;

// A date missing its month or day is read as the last of that year or month, so a bare "2022"
// is never placed before "Mar 2022", and every date still gets a place in one total order.
const keyOf = ({ year, month, day }) => year * 10000 + (month || 12) * 100 + (day || 31);

/** The end and start of a date text as numbers that can be compared: { end, start }, or null when there is no date. */
export function dateSpan(text) {
  const s = String(text ?? "").trim();
  if (!s) return null;
  const parts = ISO_ONLY.test(s) ? [s] : s.split(SPLIT).map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;

  const read = (part) => {
    const d = parseDateToken(part);
    return d ? keyOf(d) : null;
  };
  const last = parts[parts.length - 1];

  if (parts.length > 1) {
    const start = read(parts[0]);
    const end = PRESENT.test(last) ? Infinity : read(last);
    if (start === null && end === null) return null;
    return { end: end ?? start, start: start ?? end };
  }
  if (PRESENT.test(last)) return { end: Infinity, start: -Infinity };
  const one = read(last);
  return one === null ? null : { end: one, start: one };
}

// Larger first.
const newerFirst = (a, b) => (a === b ? 0 : a > b ? -1 : 1);

/** A copy of `items`, most recent first. `getDate(item)` gives the date text of one item. */
export function sortByRecency(items, getDate) {
  const rows = (items || []).map((item, index) => ({ item, index, span: dateSpan(getDate(item)) }));
  const dated = rows
    .filter((r) => r.span)
    .sort((a, b) => newerFirst(a.span.end, b.span.end) || newerFirst(a.span.start, b.span.start) || a.index - b.index);
  const undated = rows.filter((r) => !r.span);
  return [...dated, ...undated].map((r) => r.item);
}
