// Which kind of Additional section a stored section is (Projects, Courses, Certifications, Languages, custom...).
//
// A type says how to recognise a section (`match`), its icon and which kind of content it holds (`kind`).
// Each section's fields, labels and placeholders live in CurriculumVitae/sections/Additional/additionalConfig.js.
// The first type whose `match` returns true wins, so custom-fields sections and specific types come before generic ones.

export const SECTION_TYPES = Object.freeze([
  { id: "custom", kind: "custom", icon: "file", match: (s) => Array.isArray(s.fields) },
  { id: "languages", kind: "languages", icon: "globe", match: (s) => s.kind === "languages" || (!s.custom && /language/i.test(s.title || "")) },
  { id: "certificates", kind: "certificates", icon: "award", match: (s) => s.kind === "certificates" || (!s.custom && /certif/i.test(s.title || "")) },
  { id: "projects", kind: "entries", icon: "folder", match: (s) => !s.custom && /project/i.test(s.title || "") },
  { id: "courses", kind: "entries", icon: "book", match: (s) => !s.custom && /course|training/i.test(s.title || "") },
  { id: "publications", kind: "entries", icon: "book", match: (s) => !s.custom && /publication/i.test(s.title || "") },
  { id: "awards", kind: "entries", icon: "award", match: (s) => !s.custom && /award|achiev/i.test(s.title || "") },
  { id: "volunteering", kind: "entries", icon: "building", match: (s) => !s.custom && /volunteer/i.test(s.title || "") },
  { id: "interests", kind: "chips", icon: "tag", match: (s) => s.kind === "chips" && /interest|hobb/i.test(s.title || "") },
  { id: "chips", kind: "chips", icon: "file", match: (s) => s.kind === "chips" },
  { id: "text", kind: "text", icon: "file", match: (s) => s.kind === "text" },
  // Any other section of entries (the user's own, "Volunteering"...).
  { id: "entries", kind: "entries", icon: "file", match: () => true },
]);

/** The type of a stored section. Always finds one (the last type matches everything). */
export const resolveSectionType = (section) => SECTION_TYPES.find((t) => t.match(section));

/** The optional parts of a standard entry. The title is always there. */
export const ENTRY_FIELDS = Object.freeze({ date: true, links: true, details: true });

/** Words a standard entries section uses, for one entry called `noun` ("project", "course"...). */
export const entryLabels = (noun, titleLabel = "Title (optional)", titlePlaceholder = "Title") => ({
  title: titleLabel,
  titlePlaceholder,
  add: `+ Add ${noun}`,
  remove: `Remove ${noun}`,
  empty: `No ${noun === "entry" ? "entries" : `${noun}s`} added yet. Click Edit to add one.`,
});

/** What a new custom section can hold. */
export const NEW_SECTION_KINDS = Object.freeze([
  { value: "entries", label: "Custom fields", hint: "Define your own fields (text, dates, URLs, bullets, paragraphs, tags)" },
  { value: "certificates", label: "Certificates", hint: "Name, provider and issue date" },
  { value: "languages", label: "Languages", hint: "A language and its level" },
  { value: "chips", label: "Tags", hint: "Short comma-separated items (interests, tools...)" },
  { value: "text", label: "Text", hint: "Free paragraphs" },
]);

/** Available field types for dynamic custom sections. */
export const CUSTOM_FIELD_TYPES = Object.freeze([
  { value: "text", label: "Text" },
  { value: "date", label: "Date" },
  { value: "links", label: "URLs" },
  { value: "bullets", label: "Bullets" },
  { value: "textarea", label: "Paragraph" },
  { value: "tags", label: "Tags" },
]);

/** Starter editable fields for a new custom-fields section (every field can be renamed, changed, or removed). */
export const createDefaultCustomFields = () => [
  { id: `field_${Date.now()}_1`, label: "Title", type: "text" },
  { id: `field_${Date.now()}_2`, label: "Date", type: "date" },
  { id: `field_${Date.now()}_3`, label: "Details", type: "bullets" },
];
