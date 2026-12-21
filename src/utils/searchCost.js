import { APIFY_USD_PER_RESULT, DEFAULT_RESULTS_PER_URL_DAY, RESULT_CEILING } from "../constants/providerConstants.js";
import { planRequests } from "./searchCoverage.js";

const DAY_S = 86_400;

/** Results per search URL per day of window, measured from earlier searches: { rate, learned }. */
export function learnedRate(samples = []) {
  const usd = samples.reduce((n, s) => n + s.usd, 0);
  const days = samples.reduce((n, s) => n + s.urlDays, 0);
  if (!(usd > 0) || !(days > 0)) return { rate: DEFAULT_RESULTS_PER_URL_DAY, learned: false };
  return { rate: usd / APIFY_USD_PER_RESULT / days, learned: true };
}

/** Search-URL days a finished search paid for, from the `urlSeconds` its plan reported. */
export const urlDaysOf = (urlSeconds = []) => urlSeconds.reduce((n, s) => n + s / DAY_S, 0);

/**
 * What a search would cost, before it runs. Uses the same plan the search will follow, so searches skipped or
 * narrowed because earlier ones already covered them are counted as such.
 * - likelyUsd: results per URL-day (measured from earlier searches, else a guess) x the window, capped per URL
 * - maxUsd: every search URL returning the most it can
 * Returns { urls, skipped, likelyUsd, maxUsd, results, learned }.
 */
export function estimateSearch({ groups, coverage = {}, windowKey = "week", samples = [], now = Date.now() }) {
  const plan = planRequests(groups, { coverage, windowKey, now });
  const { rate, learned } = learnedRate(samples);
  const results = plan.urlSeconds.reduce((n, sec) => n + Math.min(RESULT_CEILING, (rate * sec) / DAY_S), 0);
  return {
    urls: plan.urlSeconds.length,
    skipped: plan.skippedUrls,
    likelyUsd: results * APIFY_USD_PER_RESULT,
    maxUsd: plan.urlSeconds.length * RESULT_CEILING * APIFY_USD_PER_RESULT,
    results: Math.round(results),
    learned,
  };
}

/** $0.42, or $0.004 when it is tiny. */
export const usd = (n) => `$${n.toFixed(n > 0 && n < 0.01 ? 3 : 2)}`;
