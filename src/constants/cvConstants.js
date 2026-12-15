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
