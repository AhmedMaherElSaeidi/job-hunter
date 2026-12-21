export const APIFY_ACTOR = "curious_coder~linkedin-jobs-scraper";
export const MAX_PARALLEL_RUNS = 4; // Apify free plan allows 5 at once

/** LinkedIn returns about 1,000 jobs per search URL at most, so this means "no cap" while staying a valid number for the actor. */
export const RESULT_CEILING = 1000;

/** curious_coder/linkedin-jobs-scraper charges $1 per 1,000 results. Used to turn dollars left into "about N results". */
export const APIFY_USD_PER_RESULT = 0.001;

/** Guess of how many results one search URL returns per day of the window, used for the cost estimate until real searches have been measured. */
export const DEFAULT_RESULTS_PER_URL_DAY = 12;

/** Repeat searches only ask for postings newer than the last search, plus this overlap so late-indexed ones are not missed. */
export const INCREMENTAL_OVERLAP_SECONDS = 3 * 3600;

/** A search that was covered this recently is not run again at all. */
export const FRESH_SECONDS = 3600;

export const FIELDS = [
  "title",
  "companyName",
  "location",
  "postedAt",
  "seniorityLevel",
  "employmentType",
  "applicantsCount",
  "link",
  "descriptionText",
];

/** LinkedIn "posted within" filter (f_TPR): r + seconds. */
export const WINDOWS = {
  day: "r86400",
  week: "r604800",
  month: "r2592000",
  "3months": "r7776000",
  "6months": "r15552000",
  "9months": "r23328000",
  year: "r31536000",
};

export const WINDOW_LABELS = {
  day: "Today",
  week: "This week",
  month: "This month",
  "3months": "3 months",
  "6months": "6 months",
  "9months": "9 months",
  year: "This year",
};