// Editable form values for each kind of Additional section, and the way back to the stored shape.
import { DEFAULT_DATE_FORMAT, EDU_DATE_MODE, LANGUAGE_LEVELS, LANGUAGE_OPTIONS, OTHER_VALUE } from "../constants/cvConstants";
import { extractEntryLinks, formatEducationDate, parseCertificates, parseEducationDate, parseLanguages } from "./cvSections";
import { formatDateValue, inferDateFormat, toIsoDate } from "./dateFormat";

// ---- entries ----
export const EMPTY_ENTRY = { title: "", dateMode: EDU_DATE_MODE.RANGE, from: "", to: "", present: false, gradYear: "", gradMonth: "", links: [""], linesText: "" };

function entriesToDraft(s) {
  const entries = (s.entries || []).map((e) => {
    const { title, links, lines } = extractEntryLinks(e);
    return { title, ...parseEducationDate(e.date), links: links.length ? links : [""], linesText: lines.map((l) => l.text).join("\n") };
  });
  return { ...s, entriesDraft: entries.length ? entries : [{ ...EMPTY_ENTRY, links: [""] }] };
}

function entriesFromDraft(d) {
  const entries = d.entriesDraft
    .map((e) => ({
      title: e.title.trim(),
      date: formatEducationDate(e),
      links: (e.links || []).map((x) => x.trim()).filter(Boolean),
      lines: e.linesText.split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ type: "li", text })),
    }))
    .filter((e) => e.title || e.links.length || e.lines.length);
  return entries.length ? { id: d.id, title: d.title, kind: "entries", entries } : null;
}

// ---- certificates ----
export const EMPTY_CERT = { name: "", provider: "", issueDate: "", dateFormat: DEFAULT_DATE_FORMAT };

function certificatesToDraft(s) {
  const list = parseCertificates(s).map((c) => ({ name: c.name || "", provider: c.provider || "", issueDate: toIsoDate(c.issueDate), dateFormat: inferDateFormat(c.issueDate) }));
  return { ...s, kind: "certificates", certsDraft: list.length ? list : [{ ...EMPTY_CERT }] };
}

function certificatesFromDraft(d) {
  const items = d.certsDraft
    .map((c) => ({ name: c.name.trim(), provider: c.provider.trim(), issueDate: formatDateValue(c.issueDate, c.dateFormat) }))
    .filter((c) => c.name || c.provider || c.issueDate);
  return items.length ? { id: d.id, title: d.title, kind: "certificates", items } : null;
}

// ---- languages ----
export const EMPTY_LANG = { language: "", level: "", langOther: "", levelOther: "" };

/** Splits a stored value into the select choice and, when it is not in the list, the typed "Other" text. */
function toChoice(value, options) {
  const v = String(value || "").trim();
  if (!v) return { choice: "", other: "" };
  const hit = options.find((o) => o.toLowerCase() === v.toLowerCase());
  return hit ? { choice: hit, other: "" } : { choice: OTHER_VALUE, other: v };
}
const fromChoice = (choice, other) => (choice === OTHER_VALUE ? other : choice).trim();

function languagesToDraft(s) {
  const list = parseLanguages(s).map((l) => {
    const lang = toChoice(l.language, LANGUAGE_OPTIONS);
    const level = toChoice(l.level, LANGUAGE_LEVELS);
    return { language: lang.choice, langOther: lang.other, level: level.choice, levelOther: level.other };
  });
  return { ...s, kind: "languages", langsDraft: list.length ? list : [{ ...EMPTY_LANG }] };
}

function languagesFromDraft(d) {
  const items = d.langsDraft
    .map((l) => ({ language: fromChoice(l.language, l.langOther), level: fromChoice(l.level, l.levelOther) }))
    .filter((l) => l.language);
  return items.length ? { id: d.id, title: d.title, kind: "languages", items } : null;
}

// ---- chips ----
const chipsToDraft = (s) => {
  const groups = (s.groups || []).map((g) => ({ label: g.label || "", raw: g.items.join(", ") }));
  return { ...s, groupsDraft: groups.length ? groups : [{ label: "", raw: "" }] };
};

function chipsFromDraft(d) {
  const groups = d.groupsDraft
    .map((g) => ({ label: g.label.trim(), items: g.raw.split(",").map((x) => x.trim()).filter(Boolean) }))
    .filter((g) => g.items.length > 0);
  return groups.length ? { id: d.id, title: d.title, kind: "chips", groups } : null;
}

// ---- text ----
const textToDraft = (s) => ({ ...s, textDraft: (s.paragraphs || []).join("\n\n") });

function textFromDraft(d) {
  const paragraphs = d.textDraft.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  return paragraphs.length ? { id: d.id, title: d.title, kind: "text", paragraphs } : null;
}

/** kind name -> { toDraft, fromDraft }: turns a stored section into editable form values and back. */
export const ADDITIONAL_DRAFTS = {
  entries: { toDraft: entriesToDraft, fromDraft: entriesFromDraft },
  certificates: { toDraft: certificatesToDraft, fromDraft: certificatesFromDraft },
  languages: { toDraft: languagesToDraft, fromDraft: languagesFromDraft },
  chips: { toDraft: chipsToDraft, fromDraft: chipsFromDraft },
  text: { toDraft: textToDraft, fromDraft: textFromDraft },
};

/** A new, empty custom section. `fields` (which optional parts an "entries" section has) is only kept for entries. */
export function createSection({ title, kind = "entries", fields }) {
  const id = `custom-${Date.now()}`;
  const clean = title.trim();
  if (kind === "chips") return { id, title: clean, kind, groups: [] };
  if (kind === "text") return { id, title: clean, kind, paragraphs: [] };
  if (kind === "certificates" || kind === "languages") return { id, title: clean, kind, items: [] };
  return { id, title: clean, kind: "entries", entries: [], ...(fields ? { fields } : {}) };
}
