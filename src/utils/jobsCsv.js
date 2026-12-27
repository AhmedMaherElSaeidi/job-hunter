import { FIELDS } from "../constants/providerConstants";

/** One row per job. `group` is the search run the job came from, so an upload rebuilds { group: Job[] }. */
export const CSV_COLUMNS = ["group", ...FIELDS];
export const DEFAULT_GROUP = "imported";

// Spreadsheet apps run cells that start with these as formulas, and job text comes from the web.
// Export guards them with a leading apostrophe and import removes that guard again.
const FORMULA_START = /^[=+\-@\t\r]/;
const GUARDED = /^'(?=[=+\-@\t\r])/;

const toCell = (value) => {
  let s = value == null ? "" : String(value);
  if (typeof value === "string" && FORMULA_START.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** { group: Job[] } -> CSV text. Starts with a BOM so Excel reads UTF-8 (accents, Arabic) correctly. */
export function rawToCsv(raw) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const [group, jobs] of Object.entries(raw || {})) {
    for (const job of jobs || []) {
      lines.push(CSV_COLUMNS.map((c) => toCell(c === "group" ? group : job[c])).join(","));
    }
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** Spreadsheets in some regions save CSV with ";" - pick whichever appears more in the header line. */
function sniffDelimiter(text) {
  const header = text.split(/\r?\n/, 1)[0] || "";
  const count = (ch) => header.split(ch).length - 1;
  return count(";") > count(",") ? ";" : ",";
}

/** RFC 4180 parser: quoted fields, "" escapes, line breaks inside quotes, CRLF or LF. */
export function parseCsv(text, delimiter = ",") {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) rows.push([...row, field]);
  return rows.filter((r) => r.some((v) => v !== ""));
}

/** CSV text -> { raw: { group: Job[] }, count }. Throws an Error with a readable message on a bad file. */
export function csvToRaw(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "");
  const [header, ...rows] = parseCsv(clean, sniffDelimiter(clean));
  if (!header) throw new Error("The file is empty.");

  const byName = Object.fromEntries(CSV_COLUMNS.map((c) => [c.toLowerCase(), c]));
  const columns = header.map((h) => byName[h.trim().toLowerCase()] || null);
  if (!columns.includes("title") && !columns.includes("link")) {
    throw new Error("This does not look like a Huntly results file: it has no title or link column.");
  }

  const raw = {};
  let count = 0;
  for (const cells of rows) {
    const job = {};
    let group = "";
    columns.forEach((col, i) => {
      if (!col) return;
      const value = (cells[i] ?? "").replace(GUARDED, "");
      if (col === "group") group = value.trim();
      else job[col] = value;
    });
    if (!job.title && !job.link) continue;
    (raw[group || DEFAULT_GROUP] ||= []).push(job);
    count++;
  }
  if (!count) throw new Error("No jobs found in this file.");
  return { raw, count };
}

function normalizeJsonJob(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const job = {
    ...item,
    title: item.title ?? item.jobTitle ?? item.position ?? "",
    companyName: item.companyName ?? item.company ?? item.company_name ?? "",
    location: item.location ?? item.place ?? "",
    postedAt: item.postedAt ?? item.posted_at ?? item.postedDate ?? item.date ?? "",
    seniorityLevel: item.seniorityLevel ?? item.seniority ?? "",
    employmentType: item.employmentType ?? item.employment_type ?? item.jobType ?? "",
    applicantsCount: item.applicantsCount ?? item.applicants ?? "",
    link: item.link ?? item.url ?? item.jobUrl ?? item.applyUrl ?? "",
    descriptionText: item.descriptionText ?? item.description ?? item.description_text ?? "",
  };
  return job.title || job.link ? job : null;
}

/** JSON text (array of jobs, { jobs/items/data/results }, or { group: Job[] }) -> { raw, count }. */
export function jsonToRaw(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "").trim();
  if (!clean) throw new Error("The file is empty.");

  let parsed;
  try {
    parsed = JSON.parse(clean);
  } catch {
    throw new Error("Could not parse this JSON file.");
  }

  const raw = {};
  let count = 0;

  const pushItems = (items, fallbackGroup = DEFAULT_GROUP) => {
    for (const item of items) {
      const job = normalizeJsonJob(item);
      if (!job) continue;
      const group = typeof item.group === "string" && item.group.trim() ? item.group.trim() : fallbackGroup;
      (raw[group] ||= []).push(job);
      count++;
    }
  };

  if (Array.isArray(parsed)) {
    pushItems(parsed);
  } else if (parsed && typeof parsed === "object") {
    const wrapped = parsed.jobs || parsed.items || parsed.data || parsed.results;
    if (Array.isArray(wrapped)) {
      pushItems(wrapped);
    } else {
      const groups = parsed.raw && typeof parsed.raw === "object" && !Array.isArray(parsed.raw) ? parsed.raw : parsed;
      for (const [group, items] of Object.entries(groups)) {
        if (Array.isArray(items)) pushItems(items, group || DEFAULT_GROUP);
      }
    }
  }

  if (!count) throw new Error("No jobs found in this JSON file.");
  return { raw, count };
}

export const countJobs = (raw) => Object.values(raw || {}).reduce((n, jobs) => n + (jobs?.length || 0), 0);
