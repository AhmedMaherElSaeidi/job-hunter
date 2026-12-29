// Editable form values for each kind of Additional section, and the way back to the stored shape.
import { DEFAULT_DATE_FORMAT, EDU_DATE_MODE, LANGUAGE_LEVELS, LANGUAGE_OPTIONS, OTHER_VALUE } from "../constants/cvConstants.js";
import { extractEntryLinks, formatEducationDate, parseCertificates, parseEducationDate, parseLanguages } from "./cvSections.js";
import { formatDateValue, inferDateFormat, toIsoDate } from "./dateFormat.js";

// ---- entries ----
export const EMPTY_ENTRY = { title: "", provider: "", client: "", tech: [], dateMode: EDU_DATE_MODE.RANGE, from: "", to: "", present: false, gradYear: "", gradMonth: "", links: [""], linesText: "" };

function entriesToDraft(s) {
  const entries = (s.entries || []).map((e, i) => {
    const { title, links, lines } = extractEntryLinks(e);
    return {
      _uid: `ent-${i}-${Date.now()}`,
      title,
      provider: e.provider || "",
      client: e.client || "",
      tech: Array.isArray(e.tech) ? [...e.tech] : [],
      ...parseEducationDate(e.date),
      links: links.length ? links : [""],
      linesText: lines.map((l) => l.text).join("\n"),
    };
  });
  return { ...s, entriesDraft: entries.length ? entries : [{ ...EMPTY_ENTRY, _uid: `ent-0-${Date.now()}`, links: [""] }] };
}

function entriesFromDraft(d) {
  const entries = d.entriesDraft
    .map((e) => ({
      title: e.title.trim(),
      provider: (e.provider || "").trim(),
      client: (e.client || "").trim(),
      tech: (e.tech || []).map((x) => x.trim()).filter(Boolean),
      date: formatEducationDate(e),
      links: (e.links || []).map((x) => x.trim()).filter(Boolean),
      lines: e.linesText.split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ type: "li", text })),
    }))
    .filter((e) => e.title || e.provider || e.client || e.tech.length || e.links.length || e.lines.length);
  return entries.length ? { id: d.id, title: d.title, kind: "entries", entries, ...(d.custom ? { custom: true } : {}) } : null;
}

// ---- custom (user-defined dynamic fields) ----
const EMPTY_DATE_DRAFT = { dateMode: EDU_DATE_MODE.RANGE, from: "", to: "", present: false, gradYear: "", gradMonth: "" };

export function makeEmptyCustomEntry(fields = []) {
  const values = {};
  for (const f of fields) {
    if (f.type === "date") values[f.id] = { ...EMPTY_DATE_DRAFT };
    else if (f.type === "links" || f.type === "tags") values[f.id] = [""];
    else values[f.id] = "";
  }
  return { values };
}

function legacyEntryToValues(e, fields) {
  const { title, links, lines } = extractEntryLinks(e);
  const values = makeEmptyCustomEntry(fields).values;
  let usedTitle = false;
  let usedDate = false;
  let usedLinks = false;
  let usedLines = false;
  for (const f of fields) {
    if (f.type === "text" && !usedTitle) {
      values[f.id] = title || "";
      usedTitle = true;
    } else if (f.type === "date" && !usedDate) {
      values[f.id] = parseEducationDate(e.date);
      usedDate = true;
    } else if (f.type === "links" && !usedLinks) {
      values[f.id] = links.length ? [...links] : [""];
      usedLinks = true;
    } else if ((f.type === "bullets" || f.type === "textarea") && !usedLines) {
      values[f.id] = lines.map((l) => l.text).join("\n");
      usedLines = true;
    }
  }
  return values;
}

function customToDraft(s) {
  const fields = (s.fields || []).map((f) => ({ ...f }));
  const entries = (s.entries || []).map((e) => {
    if (!e.values) return { values: legacyEntryToValues(e, fields) };
    const values = makeEmptyCustomEntry(fields).values;
    for (const f of fields) {
      const raw = e.values[f.id];
      if (f.type === "date") values[f.id] = typeof raw === "string" ? parseEducationDate(raw) : { ...EMPTY_DATE_DRAFT, ...(raw || {}) };
      else if (f.type === "links") values[f.id] = Array.isArray(raw) && raw.length ? [...raw] : [""];
      else if (f.type === "bullets") values[f.id] = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
      else if (f.type === "tags") {
        const items = Array.isArray(raw) ? raw.filter(Boolean) : String(raw || "").split(",").map((t) => t.trim()).filter(Boolean);
        values[f.id] = items.length ? [...items, ""] : [""];
      }
      else values[f.id] = String(raw || "");
    }
    return { values };
  });
  return {
    ...s,
    fieldsDraft: fields,
    entriesDraft: entries.length ? entries : [makeEmptyCustomEntry(fields)],
  };
}

function customFromDraft(d) {
  const fields = (d.fieldsDraft || [])
    .map((f) => ({ id: f.id, label: String(f.label || "").trim(), type: f.type }))
    .filter((f) => f.label);

  const entries = (d.entriesDraft || [])
    .map((entry) => {
      const values = {};
      let title = "";
      let date = "";
      const links = [];
      const lines = [];
      let hasAny = false;

      for (const f of fields) {
        const raw = entry.values?.[f.id];
        if (f.type === "date") {
          const formatted = typeof raw === "string" ? raw.trim() : formatEducationDate(raw || {});
          values[f.id] = formatted;
          if (formatted) {
            hasAny = true;
            if (!date) date = formatted;
            else lines.push({ type: "ln", text: `${f.label}: ${formatted}` });
          }
        } else if (f.type === "links") {
          const list = (Array.isArray(raw) ? raw : []).map((x) => String(x || "").trim()).filter(Boolean);
          values[f.id] = list;
          if (list.length) {
            hasAny = true;
            links.push(...list);
          }
        } else if (f.type === "bullets") {
          const list = String(raw || "").split("\n").map((x) => x.trim()).filter(Boolean);
          values[f.id] = list;
          if (list.length) {
            hasAny = true;
            list.forEach((text) => lines.push({ type: "li", text }));
          }
        } else if (f.type === "tags") {
          const list = (Array.isArray(raw) ? raw : String(raw || "").split(",")).map((x) => String(x || "").trim()).filter(Boolean);
          values[f.id] = list;
          if (list.length) {
            hasAny = true;
            lines.push({ type: "ln", text: `${f.label}: ${list.join(", ")}` });
          }
        } else if (f.type === "textarea") {
          const text = String(raw || "").trim();
          values[f.id] = text;
          if (text) {
            hasAny = true;
            text.split(/\n+/).map((x) => x.trim()).filter(Boolean).forEach((t) => lines.push({ type: "ln", text: t }));
          }
        } else {
          const text = String(raw || "").trim();
          values[f.id] = text;
          if (text) {
            hasAny = true;
            if (!title) title = text;
            else lines.push({ type: "ln", text: `${f.label}: ${text}` });
          }
        }
      }
      return hasAny ? { title, date, links, lines, values } : null;
    })
    .filter(Boolean);

  return { id: d.id, title: d.title, kind: "entries", custom: true, fields, entries };
}

// ---- certificates ----
export const EMPTY_CERT = { name: "", provider: "", issueDate: "", dateFormat: DEFAULT_DATE_FORMAT };

function certificatesToDraft(s) {
  const list = parseCertificates(s).map((c, i) => ({
    _uid: `cert-${i}-${Date.now()}`,
    name: c.name || "",
    provider: c.provider || "",
    issueDate: toIsoDate(c.issueDate),
    dateFormat: inferDateFormat(c.issueDate),
  }));
  return { ...s, kind: "certificates", certsDraft: list.length ? list : [{ ...EMPTY_CERT, _uid: `cert-0-${Date.now()}` }] };
}

function certificatesFromDraft(d) {
  const items = d.certsDraft
    .map((c) => ({ name: c.name.trim(), provider: c.provider.trim(), issueDate: formatDateValue(c.issueDate, c.dateFormat) }))
    .filter((c) => c.name || c.provider || c.issueDate);
  return items.length ? { id: d.id, title: d.title, kind: "certificates", items, ...(d.custom ? { custom: true } : {}) } : null;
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
  return items.length ? { id: d.id, title: d.title, kind: "languages", items, ...(d.custom ? { custom: true } : {}) } : null;
}

// ---- chips ----
const chipsToDraft = (s) => {
  const groups = (s.groups || []).map((g) => ({ label: g.label || "", items: [...g.items, ""] }));
  return { ...s, groupsDraft: groups.length ? groups : [{ label: "", items: [""] }] };
};

function chipsFromDraft(d) {
  const groups = d.groupsDraft
    .map((g) => ({ label: g.label.trim(), items: (g.items || []).map((x) => x.trim()).filter(Boolean) }))
    .filter((g) => g.items.length > 0);
  return groups.length ? { id: d.id, title: d.title, kind: "chips", groups, ...(d.custom ? { custom: true } : {}) } : null;
}

// ---- text ----
const textToDraft = (s) => ({ ...s, textDraft: (s.paragraphs || []).join("\n\n") });

function textFromDraft(d) {
  const paragraphs = d.textDraft.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  return paragraphs.length ? { id: d.id, title: d.title, kind: "text", paragraphs, ...(d.custom ? { custom: true } : {}) } : null;
}

/** kind name -> { toDraft, fromDraft }: turns a stored section into editable form values and back. */
export const ADDITIONAL_DRAFTS = {
  entries: { toDraft: entriesToDraft, fromDraft: entriesFromDraft },
  custom: { toDraft: customToDraft, fromDraft: customFromDraft },
  certificates: { toDraft: certificatesToDraft, fromDraft: certificatesFromDraft },
  languages: { toDraft: languagesToDraft, fromDraft: languagesFromDraft },
  chips: { toDraft: chipsToDraft, fromDraft: chipsFromDraft },
  text: { toDraft: textToDraft, fromDraft: textFromDraft },
};

/** A new, empty custom section. `fields` is an array of user-defined fields for custom sections. */
export function createSection({ title, kind = "entries", fields, custom = false }) {
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean = title.trim();
  const flag = custom ? { custom: true } : {};
  if (kind === "chips") return { id, title: clean, kind, groups: [], ...flag };
  if (kind === "text") return { id, title: clean, kind, paragraphs: [], ...flag };
  if (kind === "certificates" || kind === "languages") return { id, title: clean, kind, items: [], ...flag };
  return { id, title: clean, kind: "entries", entries: [], ...(fields ? { fields } : {}), ...flag };
}
