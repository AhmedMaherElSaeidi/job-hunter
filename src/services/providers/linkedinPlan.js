import { RESULT_CEILING } from "../../constants/providerConstants.js";
import { TITLES_PER_URL, VISA_QUERY, WORK_MODE, WORK_TYPE_PARAM } from "../../constants/searchConstants.js";

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const quote = (t) => `"${String(t).replace(/"/g, "")}"`;

/** ("A" OR "B") [AND ("visa sponsorship" OR "relocation")]: one search covers several titles and LinkedIn returns each posting once. */
export function keywordQuery(titles, visa) {
  const t = titles.length > 1 ? `(${titles.map(quote).join(" OR ")})` : quote(titles[0]);
  return visa ? `${t} AND ${VISA_QUERY}` : t;
}

/** {TPR} is replaced with the chosen posted-within window when the run starts. */
export const searchUrl = (keywords, location, workTypes) =>
  `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keywords)}` +
  `&location=${encodeURIComponent(location)}&f_TPR={TPR}&f_WT=${workTypes}`;

/**
 * Plan -> Apify run groups { [targetId]: { urls, limit } }.
 * - one URL per country and per chunk of titles (titles are OR-ed, so nothing is searched twice)
 * - one URL covers on-site, hybrid and remote together, so a posting is never billed twice for it
 * - no result cap: LinkedIn's own per-search ceiling applies
 */
export function buildLinkedInGroups({ titles = [], targets = [], mode = WORK_MODE.ANY, visa = false }) {
  const clean = [...new Set(titles.map((t) => String(t).trim()).filter(Boolean))];
  if (!clean.length) return {};
  const queries = chunk(clean, TITLES_PER_URL).map((c) => keywordQuery(c, visa));
  const workTypes = WORK_TYPE_PARAM[mode] || WORK_TYPE_PARAM[WORK_MODE.ANY];
  const groups = {};
  for (const target of targets) {
    const urls = [...new Set(target.countries.flatMap((country) => queries.map((q) => searchUrl(q, country, workTypes))))];
    if (urls.length) groups[target.id] = { urls, limit: RESULT_CEILING };
  }
  return groups;
}