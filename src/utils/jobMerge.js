import { jobId } from "./jobScoring.js";

/** Same posting, whichever search found it: LinkedIn job id from the link, else title + company + place. */
export const jobKey = (job) => jobId(job.link) || `${job.title}|${job.companyName}|${job.location}`.toLowerCase();

/**
 * Adds { group: Job[] } to the jobs already held, skipping ones already there.
 * Returns { raw, added, duplicates }; `raw` is the very same object when nothing was added.
 */
export function mergeJobs(raw, incoming) {
  const seen = new Set(Object.values(raw).flatMap((jobs) => jobs.map(jobKey)));
  const next = { ...raw };
  let added = 0;
  let duplicates = 0;
  for (const [group, items] of Object.entries(incoming)) {
    const fresh = [];
    for (const job of items || []) {
      if (!job || (!job.title && !job.link)) continue;
      const key = jobKey(job);
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      fresh.push(job);
    }
    if (fresh.length) next[group] = [...(next[group] || []), ...fresh];
    added += fresh.length;
  }
  return { raw: added ? next : raw, added, duplicates };
}
