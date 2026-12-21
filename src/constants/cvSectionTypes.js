// The configuration of every kind of Additional section (Projects, Courses, Certifications...), in one place.
//
// A section type says three things: how to recognise a section (`match`), how it looks (`icon`, `labels`)
// and which fields it has (`fields`). To change what Courses (or any other type) asks for, edit its entry here.
//
//   kind     which editor/view draws it: "entries" | "certificates" | "languages" | "chips" | "text"
//   fields   entries only. title is always there; date, links, details can be switched off.
//            A field that is switched off is not offered in the editor, but data already stored in it is kept.
//   labels   the words the editor and the empty state use
//
// The first type whose `match` returns true wins, so the specific ones come before the generic ones.

const has = (re) => (s) => re.test(s.title || "");

const ENTRY_FIELDS = Object.freeze({ date: true, links: true, details: true });
const entryLabels = (noun, titleLabel = "Title (optional)", titlePlaceholder = "Title") => ({
  title: titleLabel,
  titlePlaceholder,
  add: `+ Add ${noun}`,
  remove: `Remove ${noun}`,
  empty: `No ${noun === "entry" ? "entries" : `${noun}s`} added yet. Click Edit to add one.`,
});

export const SECTION_TYPES = Object.freeze([
  {
    id: "languages",
    kind: "languages",
    icon: "globe",
    match: (s) => s.kind === "languages" || /language/i.test(s.title || ""),
  },
  {
    id: "certificates",
    kind: "certificates",
    icon: "award",
    match: (s) => s.kind === "certificates" || /certif/i.test(s.title || ""),
    // Certificates are the only section with a provider (issuer).
    labels: { name: "Certificate Name", namePlaceholder: "Certificate name", provider: "Provider", providerPlaceholder: "Issuer / Organization", add: "+ Add certificate", remove: "Remove certificate", empty: "No certificates added yet. Click Edit to add a certificate." },
  },
  {
    id: "projects",
    kind: "entries",
    icon: "folder",
    match: has(/project/i),
    fields: ENTRY_FIELDS,
    labels: entryLabels("project", "Project Name", "Project name"),
  },
  {
    id: "courses",
    kind: "entries",
    icon: "book",
    match: has(/course|training/i),
    // A course is a title and when it was taken. No provider, links or details.
    fields: { date: true, links: false, details: false },
    labels: entryLabels("course", "Course title", "Course title"),
  },
  {
    id: "publications",
    kind: "entries",
    icon: "book",
    match: has(/publication/i),
    fields: ENTRY_FIELDS,
    labels: entryLabels("publication", "Publication title", "Publication title"),
  },
  {
    id: "awards",
    kind: "entries",
    icon: "award",
    match: has(/award|achiev/i),
    fields: ENTRY_FIELDS,
    labels: entryLabels("award", "Award title", "Award title"),
  },
  {
    id: "interests",
    kind: "chips",
    icon: "tag",
    match: (s) => s.kind === "chips" && /interest|hobb/i.test(s.title || ""),
  },
  { id: "chips", kind: "chips", icon: "file", match: (s) => s.kind === "chips" },
  { id: "text", kind: "text", icon: "file", match: (s) => s.kind === "text" },
  {
    id: "entries",
    kind: "entries",
    icon: "file",
    match: () => true,
    fields: ENTRY_FIELDS,
    labels: entryLabels("entry"),
  },
]);

/**
 * The type of a stored section. Always finds one (the last type matches everything).
 * A section the user created with their own choice of fields carries `fields`, which wins over the type's default.
 */
export function resolveSectionType(section) {
  const type = SECTION_TYPES.find((t) => t.match(section));
  return type.kind === "entries" && section.fields ? { ...type, fields: { ...type.fields, ...section.fields } } : type;
}

/** What a new custom section can hold. */
export const NEW_SECTION_KINDS = Object.freeze([
  { value: "entries", label: "Entries", hint: "A title with optional date, URLs and details (projects, courses...)" },
  { value: "certificates", label: "Certificates", hint: "Name, provider and issue date" },
  { value: "languages", label: "Languages", hint: "A language and its level" },
  { value: "chips", label: "Tags", hint: "Short comma-separated items (interests, tools...)" },
  { value: "text", label: "Text", hint: "Free paragraphs" },
]);

/** The optional parts of an "entries" section, as checkboxes. The title is always there. */
export const ENTRY_FIELD_OPTIONS = Object.freeze([
  { key: "date", label: "Date" },
  { key: "links", label: "URLs" },
  { key: "details", label: "Details" },
]);

export const DEFAULT_NEW_FIELDS = Object.freeze({ date: true, links: true, details: true });
