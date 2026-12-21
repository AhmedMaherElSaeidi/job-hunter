// Options for sorting, filtering and paging the job results.

export const PAGE_SIZES = Object.freeze([10, 20, 50, 100, 200, 1000]);
export const DEFAULT_PAGE_SIZE = 10;

export const SORTS = Object.freeze([
  ["score", "Best match"],
  ["newest", "Newest first"],
  ["skills", "Most skills matched"],
  ["company", "Company A to Z"],
]);

export const POSTED_WINDOWS = Object.freeze([
  ["any", "Any time"],
  ["1", "Last 24 hours"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
]);

// Same cut-offs as the score badge on a job card (high 70+, mid 40+).
export const SCORE_BANDS = Object.freeze([
  ["0", "Any score"],
  ["40", "Good match (40+)"],
  ["70", "Strong match (70+)"],
]);

// Years of experience a posting asks for, grouped. "none" = the posting does not say.
export const EXPERIENCE_BANDS = Object.freeze([
  ["none", "Not stated"],
  ["0-1", "0 to 1 years"],
  ["2-3", "2 to 3 years"],
  ["4-5", "4 to 5 years"],
  ["6+", "6+ years"],
]);

// Most choices shown per group in the filter menu, most common first.
export const MAX_FILTER_OPTIONS = 14;
