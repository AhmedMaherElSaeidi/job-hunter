// Which kind of Additional section a stored section is (Projects, Courses, Certifications, Languages...).
//
// A type says how to recognise a section (`match`), its icon and which kind of content it holds (`kind`).
// What each type asks for (its fields and labels) lives in its own component: ProjectsBody, CoursesBody, ...
// The first type whose `match` returns true wins, so the specific ones come before the generic ones.

const has = (re) => (s) => re.test(s.title || "");

export const SECTION_TYPES = Object.freeze([
  { id: "languages", kind: "languages", icon: "globe", match: (s) => s.kind === "languages" || /language/i.test(s.title || "") },
  { id: "certificates", kind: "certificates", icon: "award", match: (s) => s.kind === "certificates" || /certif/i.test(s.title || "") },
  { id: "projects", kind: "entries", icon: "folder", match: has(/project/i) },
  { id: "courses", kind: "entries", icon: "book", match: has(/course|training/i) },
  { id: "publications", kind: "entries", icon: "book", match: has(/publication/i) },
  { id: "awards", kind: "entries", icon: "award", match: has(/award|achiev/i) },
  { id: "interests", kind: "chips", icon: "tag", match: (s) => s.kind === "chips" && /interest|hobb/i.test(s.title || "") },
  { id: "chips", kind: "chips", icon: "file", match: (s) => s.kind === "chips" },
  { id: "text", kind: "text", icon: "file", match: (s) => s.kind === "text" },
  // Any other section of entries (the user's own, "Volunteering"...).
  { id: "entries", kind: "entries", icon: "file", match: () => true },
]);

/** The type of a stored section. Always finds one (the last type matches everything). */
export const resolveSectionType = (section) => SECTION_TYPES.find((t) => t.match(section));

/** The optional parts of an entry. The title is always there. */
export const ENTRY_FIELDS = Object.freeze({ date: true, links: true, details: true });

/** Words an entries section uses, for one entry called `noun` ("project", "course"...). */
export const entryLabels = (noun, titleLabel = "Title (optional)", titlePlaceholder = "Title") => ({
  title: titleLabel,
  titlePlaceholder,
  add: `+ Add ${noun}`,
  remove: `Remove ${noun}`,
  empty: `No ${noun === "entry" ? "entries" : `${noun}s`} added yet. Click Edit to add one.`,
});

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
