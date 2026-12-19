import { FRESH_SECONDS, INCREMENTAL_OVERLAP_SECONDS, WINDOWS } from "../constants/providerConstants.js";

export const TPR = "{TPR}";

export const windowSeconds = (windowKey) => Number(String(WINDOWS[windowKey] || WINDOWS.week).slice(1));

/** Coverage of one search URL after another run: postings published in [from, to] are in the results. */
export function mergeCoverage(prev, from, to) {
  return prev && from <= prev.to ? { from: Math.min(prev.from, from), to: Math.max(prev.to, to) } : { from, to };
}

/**
 * Decides, per search URL, how much to ask the provider for.
 *   coverage: { [urlTemplate]: { from, to } } in ms, from earlier searches
 * - never searched (or its coverage does not reach back to the window): the whole window
 * - searched before: only postings newer than that search, plus a small overlap
 * - searched a moment ago: not at all
 * Returns { groups, tracking, skippedUrls, narrowedUrls, totalUrls }. `groups` has {TPR} already filled in;
 * `tracking[group]` lists what each run will cover, for markCovered once the run has succeeded.
 */
export function planRequests(groups, { coverage = {}, windowKey = "week", now = Date.now() } = {}) {
  const wantSeconds = windowSeconds(windowKey);
  const requestedFrom = now - wantSeconds * 1000;
  const out = {};
  const tracking = {};
  let skippedUrls = 0;
  let narrowedUrls = 0;
  let totalUrls = 0;

  for (const [name, group] of Object.entries(groups)) {
    const urls = [];
    const tracked = [];
    for (const template of group.urls) {
      totalUrls++;
      const cov = coverage[template];
      const usable = template.includes(TPR) && cov && cov.from <= requestedFrom && cov.to >= requestedFrom;
      if (usable && now - cov.to < FRESH_SECONDS * 1000) {
        skippedUrls++;
        continue;
      }
      const seconds = usable
        ? Math.min(wantSeconds, Math.ceil((now - cov.to) / 1000) + INCREMENTAL_OVERLAP_SECONDS)
        : wantSeconds;
      if (seconds < wantSeconds) narrowedUrls++;
      urls.push(template.replace(TPR, `r${seconds}`));
      if (template.includes(TPR)) tracked.push({ template, from: now - seconds * 1000 });
    }
    if (urls.length) {
      out[name] = { ...group, urls };
      tracking[name] = tracked;
    }
  }
  return { groups: out, tracking, skippedUrls, narrowedUrls, totalUrls };
}
