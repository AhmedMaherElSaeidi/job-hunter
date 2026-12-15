export const CV_STORAGE_KEY = 'huntly.cv.v1';

/** Sections the user can drag to reorder. Profile is always pinned at the top. */
export const SECTION = Object.freeze({
  SUMMARY: 'summary',
  EXPERIENCE: 'experience',
  INTERNSHIPS: 'internships',
  EDUCATION: 'education',
  SKILLS: 'skills',
  ADDITIONAL: 'additional',
});

export const SECTION_TITLES = Object.freeze({
  [SECTION.SUMMARY]: 'Professional Summary',
  [SECTION.EXPERIENCE]: 'Work Experience',
  [SECTION.INTERNSHIPS]: 'Internships',
  [SECTION.EDUCATION]: 'Education',
  [SECTION.SKILLS]: 'Skills',
  [SECTION.ADDITIONAL]: 'Additional Information',
});

export const DEFAULT_SECTION_ORDER = Object.freeze([
  SECTION.SUMMARY,
  SECTION.EXPERIENCE,
  SECTION.INTERNSHIPS,
  SECTION.EDUCATION,
  SECTION.SKILLS,
  SECTION.ADDITIONAL,
]);

/** The three profile links. Each can be shown as the raw URL or as clickable text. */
export const LINK_KEYS = Object.freeze(['linkedin', 'portfolio', 'github']);

export const LINK_DEFAULT_LABELS = Object.freeze({
  linkedin: 'LinkedIn',
  portfolio: 'Portfolio',
  github: 'GitHub',
});

export const LINK_PLACEHOLDERS = Object.freeze({
  linkedin: 'linkedin.com/in/your-name',
  portfolio: 'your-site.com',
  github: 'github.com/your-name',
});

export const EDUCATION_DATE_MODE = Object.freeze({
  YEAR: 'year',
  MONTH_YEAR: 'monthYear',
  RANGE: 'range',
});

export const EDUCATION_DATE_MODE_OPTIONS = Object.freeze([
  { value: EDUCATION_DATE_MODE.YEAR, label: 'Graduation year only' },
  { value: EDUCATION_DATE_MODE.MONTH_YEAR, label: 'Graduation month & year' },
  { value: EDUCATION_DATE_MODE.RANGE, label: 'From – To' },
]);

export const MONTHS = Object.freeze([
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]);

export const PRESENT_LABEL = 'Present';
