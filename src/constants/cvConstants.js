// Section keys, link keys and education date modes shared by the CV store, parser, editor and PDF export.

/** Core sections the user can drag to reorder. Personal info is always pinned at the top. */
export const CORE_SECTION = Object.freeze({
  SUMMARY: "summary",
  EXPERIENCE: "experience",
  INTERNSHIPS: "internships",
  EDUCATION: "education",
  SKILLS: "skills",
});

/** Default order of the core sections. Extra sections (projects, certificates...) follow after them. */
export const DEFAULT_CORE_ORDER = Object.freeze([
  CORE_SECTION.SUMMARY,
  CORE_SECTION.EXPERIENCE,
  CORE_SECTION.INTERNSHIPS,
  CORE_SECTION.EDUCATION,
  CORE_SECTION.SKILLS,
]);

/** Order keys of extra sections are "add:<section id>". */
export const ADDITIONAL_PREFIX = "add:";

/** Profile links that can be printed either as the URL itself or as clickable text. */
export const LINK_KEYS = Object.freeze(["linkedin", "github", "portfolio"]);

export const LINK_LABELS = Object.freeze({
  linkedin: "LinkedIn",
  github: "GitHub",
  portfolio: "Portfolio",
});

export const EDU_DATE_MODE = Object.freeze({
  YEAR: "year",
  MONTH_YEAR: "monthYear",
  RANGE: "range",
});

export const EDU_DATE_MODE_OPTIONS = Object.freeze([
  { value: EDU_DATE_MODE.YEAR, label: "Graduation year only" },
  { value: EDU_DATE_MODE.MONTH_YEAR, label: "Graduation month & year" },
  { value: EDU_DATE_MODE.RANGE, label: "From – To" },
]);

/** Quick-add buttons for extra sections: [title, kind]. */
export const EXTRA_PRESETS = Object.freeze([
  ["Projects", "entries"],
  ["Certifications", "certificates"],
  ["Languages", "languages"],
  ["Courses", "entries"],
  ["Publications", "entries"],
  ["Awards", "entries"],
  ["Volunteering", "entries"],
  ["Interests", "chips"],
]);

/** How a single date is written on the CV: 09/05/2024, 05/2024 or 2024. */
export const DATE_FORMAT = Object.freeze({
  DMY: "dmy",
  MY: "my",
  Y: "y",
});

export const DEFAULT_DATE_FORMAT = DATE_FORMAT.MY;

export const DATE_FORMAT_OPTIONS = Object.freeze([
  { value: DATE_FORMAT.DMY, label: "dd/mm/yyyy" },
  { value: DATE_FORMAT.MY, label: "mm/yyyy" },
  { value: DATE_FORMAT.Y, label: "yyyy" },
]);

/** Date choices for any entry (internships, courses, awards...): the same three modes education uses. */
export const DATE_MODE_OPTIONS = Object.freeze([
  { value: EDU_DATE_MODE.YEAR, label: "Year only" },
  { value: EDU_DATE_MODE.MONTH_YEAR, label: "Month & year" },
  { value: EDU_DATE_MODE.RANGE, label: "From – To" },
]);

/** Value of the "Other..." choice in the language and proficiency selects. */
export const OTHER_VALUE = "__other__";

export const LANGUAGE_OPTIONS = Object.freeze([
  "English",
  "Arabic",
  "French",
  "German",
  "Spanish",
  "Italian",
  "Portuguese",
  "Russian",
  "Chinese (Mandarin)",
  "Japanese",
  "Korean",
  "Turkish",
  "Hindi",
  "Urdu",
  "Persian (Farsi)",
  "Dutch",
  "Polish",
  "Swedish",
  "Greek",
  "Hebrew",
  "Indonesian",
  "Bengali",
]);

export const LANGUAGE_LEVELS = Object.freeze([
  "Native",
  "Bilingual",
  "Fluent",
  "Proficient (C2)",
  "Advanced (C1)",
  "Upper Intermediate (B2)",
  "Intermediate (B1)",
  "Basic",
]);
