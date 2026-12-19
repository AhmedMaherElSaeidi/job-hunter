import { EXPERIENCE_BANDS, MAX_FILTER_OPTIONS } from "../constants/resultsConstants";

/**
 * Filtering, sorting and paging of ranked jobs (the objects rankJobs returns).
 * Pure functions: no search runs and no tokens are spent.
 */

export const EMPTY_FILTERS = Object.freeze({
  query: "",
  workType: "all", // "all" | "Remote" | "On-site / hybrid"
  visaOnly: false, // sponsorship or relocation wording
  hideBlocked: false, // hide jobs that refuse sponsorship / nationals only
  minScore: 0,
  seniority: [],
  experience: [], // bands from EXPERIENCE_BANDS
  employmentTypes: [],
  countries: [],
  skills: [],
  allSkills: false, // false: any selected skill, true: every selected skill
  posted: "any", // "any" or a number of days
});

const lower = (v) => String(v ?? "").toLowerCase();
const hasVisaHelp = (j) => j.visa.tier === "sponsorship" || j.visa.tier === "relocation";

/** Years asked for -> band id ("none" when the posting does not say). */
export function experienceBand(years) {
  if (years === null || years === undefined) return "none";
  return years <= 1 ? "0-1" : years <= 3 ? "2-3" : years <= 5 ? "4-5" : "6+";
}

/** "Berlin, Germany" -> "Germany". */
export const countryOf = (location) => String(location || "").split(",").pop().trim();

/** Age of a posting in days from an ISO date or "3 days ago". null when it cannot be read. */
export function postedAgeDays(postedAt, now = new Date()) {
  const text = lower(postedAt).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const time = Date.parse(text.length === 10 ? `${text}T00:00:00Z` : text);
    return Number.isNaN(time) ? null : Math.max(0, (now.getTime() - time) / 86400000);
  }
  const m = /(\d+)\s*(minute|hour|day|week|month)s?\s*ago/.exec(text);
  if (!m) return text === "today" || text === "just now" ? 0 : null;
  return Number(m[1]) * { minute: 1 / 1440, hour: 1 / 24, day: 1, week: 7, month: 30 }[m[2]];
}

/** Choices for the filter menu, taken from the jobs themselves: [{ value, count }], most common first. */
export function getFilterOptions(jobs, max = MAX_FILTER_OPTIONS) {
  const tally = (values) => {
    const counts = new Map();
    for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([value, count]) => ({ value, count }));
  };
  const bands = new Map();
  for (const j of jobs) bands.set(experienceBand(j.years), (bands.get(experienceBand(j.years)) || 0) + 1);
  return {
    experience: EXPERIENCE_BANDS.filter(([id]) => bands.has(id)).map(([id, label]) => ({ value: id, label, count: bands.get(id) })),
    seniority: tally(jobs.map((j) => j.seniority)),
    employmentTypes: tally(jobs.map((j) => j.employmentType)),
    countries: tally(jobs.map((j) => countryOf(j.location))),
    skills: tally(jobs.flatMap((j) => j.matched)),
    scored: jobs.some((j) => j.score !== null),
    hasVisa: jobs.some(hasVisaHelp),
  };
}

/** How many filters differ from "show everything". */
export function countActiveFilters(f) {
  return [
    f.query.trim() !== "",
    f.workType !== "all",
    f.visaOnly,
    f.hideBlocked,
    f.minScore > 0,
    f.seniority.length > 0,
    f.experience.length > 0,
    f.employmentTypes.length > 0,
    f.countries.length > 0,
    f.skills.length > 0,
    f.posted !== "any",
  ].filter(Boolean).length;
}

export function applyJobFilters(jobs, f, now = new Date()) {
  const q = f.query.trim().toLowerCase();
  const seniority = f.seniority.map(lower);
  const types = f.employmentTypes.map(lower);
  const countries = f.countries.map(lower);
  const skills = f.skills.map(lower);
  const days = f.posted === "any" ? null : Number(f.posted);

  return jobs.filter((j) => {
    if (f.workType !== "all" && j.workType !== f.workType) return false;
    if (f.visaOnly && !hasVisaHelp(j)) return false;
    if (f.hideBlocked && j.visa.tier === "blocked") return false;
    if (f.minScore > 0 && (j.score ?? -1) < f.minScore) return false;
    if (seniority.length && !seniority.includes(lower(j.seniority))) return false;
    if (f.experience.length && !f.experience.includes(experienceBand(j.years))) return false;
    if (types.length && !types.includes(lower(j.employmentType))) return false;
    if (countries.length && !countries.includes(lower(countryOf(j.location)))) return false;
    if (skills.length) {
      const have = j.matched.map(lower);
      if (!(f.allSkills ? skills.every((s) => have.includes(s)) : skills.some((s) => have.includes(s)))) return false;
    }
    if (days !== null) {
      const age = postedAgeDays(j.postedAt, now);
      if (age !== null && age > days) return false; // an unreadable date stays visible
    }
    return !q || `${j.title} ${j.company} ${j.location} ${j.matched.join(" ")}`.toLowerCase().includes(q);
  });
}

/** "score" keeps the order rankJobs already gave. Other sorts fall back to it for ties. */
export function sortJobs(jobs, sort = "score", now = new Date()) {
  if (sort === "score") return jobs;
  const rank = new Map(jobs.map((j, i) => [j.id, i]));
  const age = (j) => postedAgeDays(j.postedAt, now) ?? Infinity; // unknown dates last
  const by = {
    newest: (a, b) => age(a) - age(b),
    skills: (a, b) => b.matched.length - a.matched.length,
    company: (a, b) => a.company.localeCompare(b.company),
  }[sort];
  return by ? [...jobs].sort((a, b) => by(a, b) || rank.get(a.id) - rank.get(b.id)) : jobs;
}

/** One page of `items`. `page` is 1-based and is clamped to a page that exists. */
export function paginate(items, page, pageSize) {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageCount,
    total,
    from: total ? start + 1 : 0,
    to: Math.min(start + pageSize, total),
  };
}
