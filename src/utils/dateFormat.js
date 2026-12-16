import { DATE_FORMAT, DEFAULT_DATE_FORMAT } from "../constants/cvConstants.js";

const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};
const YEAR = "(?:19|20)\\d{2}";
const pad = (n) => String(n).padStart(2, "0");

/** Reads a date written in any supported way into { year, month, day } (month and day may be null). */
export function parseDateToken(token) {
  const s = String(token || "").trim();
  if (!s) return null;
  let m = s.match(new RegExp(`^(${YEAR})-(\\d{2})(?:-(\\d{2}))?$`));
  if (m) return { year: +m[1], month: +m[2], day: m[3] ? +m[3] : null };
  m = s.match(new RegExp(`\\b(\\d{1,2})[/.](\\d{1,2})[/.](${YEAR})\\b`));
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12)
    return { year: +m[3], month: +m[2], day: +m[1] };
  m = s.match(
    new RegExp(
      `\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(${YEAR})\\b`,
      "i",
    ),
  );
  if (m) return { year: +m[2], month: MONTHS[m[1].toLowerCase()], day: null };
  m = s.match(new RegExp(`\\b(\\d{1,2})/(${YEAR})\\b`));
  if (m && +m[1] >= 1 && +m[1] <= 12) return { year: +m[2], month: +m[1], day: null };
  m = s.match(new RegExp(`\\b(${YEAR})\\b`));
  return m ? { year: +m[1], month: null, day: null } : null;
}

/** Any supported date text -> "YYYY-MM-DD" (the value the editor works with), or "" if it is not a date. */
export function toIsoDate(token) {
  const d = parseDateToken(token);
  return d ? `${d.year}-${pad(d.month || 1)}-${pad(d.day || 1)}` : "";
}

/** Which format a stored date was written in, so the editor opens with the right choice. */
export function inferDateFormat(token) {
  const d = parseDateToken(token);
  if (!d) return DEFAULT_DATE_FORMAT;
  if (d.day) return DATE_FORMAT.DMY;
  if (d.month) return DATE_FORMAT.MY;
  return DATE_FORMAT.Y;
}

/** "YYYY-MM-DD" + format -> "09/05/2024", "05/2024" or "2024". */
export function formatDateValue(iso, format = DEFAULT_DATE_FORMAT) {
  const d = parseDateToken(iso);
  if (!d) return "";
  if (format === DATE_FORMAT.Y) return String(d.year);
  if (format === DATE_FORMAT.DMY) return `${pad(d.day || 1)}/${pad(d.month || 1)}/${d.year}`;
  return `${pad(d.month || 1)}/${d.year}`;
}
