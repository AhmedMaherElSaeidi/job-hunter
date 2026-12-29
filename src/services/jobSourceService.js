import { planRequests } from "../utils/searchCoverage";
import { getProvider } from "./providers";

export const testProvider = (id, token, account) => getProvider(id).testConnection(token, account);

/** Monthly quota of one token: { usedUsd, limitUsd, leftUsd, approxResults, resetsAt } or null when unsupported. */
export const getProviderQuota = (id, token) => {
  const provider = getProvider(id);
  if (!provider.getQuota) return null;
  return provider.getQuota(token);
};

/** Search params -> run groups. Pass `groups` directly, or just `urls` (+ optional `limit`, `name`). */
export function buildGroups(params = {}) {
  if (params.groups && Object.keys(params.groups).length) return params.groups;
  const urls = (params.urls || []).map((u) => String(u).trim()).filter(Boolean);
  if (!urls.length) throw new Error("Add at least one search URL.");
  const limit = Number(params.limit) > 0 ? Number(params.limit) : 10;
  return { [params.name || "manual"]: { urls, limit } };
}

/** Titles + places + filters -> run groups, in the way the provider's job source wants them. */
export function buildPlanGroups(providerId, plan) {
  const provider = getProvider(providerId);
  const groups = provider.buildGroups?.(plan) || {};
  if (!Object.keys(groups).length) throw new Error("Pick at least one job title and one place to search.");
  return groups;
}

/** { runs, urls } of a plan, or null when it is empty. */
export function planStats(providerId, plan) {
  try {
    const groups = Object.values(buildPlanGroups(providerId, plan));
    return { runs: groups.length, urls: groups.reduce((n, g) => n + g.urls.length, 0) };
  } catch {
    return null;
  }
}

/**
 * Credentials to try, in order: the selected provider's tokens in the order they were listed.
 * Tokens already known to have no quota left are skipped. Only the first token is used unless the
 * provider's "switch to the next token automatically" option is on.
 */
export function credentialOrder({ selectedId, accounts, quota = {}, names = {} }) {
  const account = accounts[selectedId];
  const provider = getProvider(selectedId);
  const label = (provider.hasCustomEndpoint && account?.name?.trim()) || provider.label;
  const seen = new Set();
  const all = (account?.tokens || [])
    .filter((t) => {
      const v = (t.value || "").trim();
      return v && !seen.has(v) && seen.add(v);
    })
    .map((t, i) => ({
      providerId: selectedId,
      account,
      token: t.value.trim(),
      label: names[selectedId]?.[t.id] || `${label} token ${i + 1}`, // the account name once it is known
      left: quota[selectedId]?.[t.id]?.leftUsd,
    }));
  if (!account?.autoSwitch) return all.slice(0, 1);
  const usable = all.filter((c) => c.left === undefined || c.left > 0);
  return usable.length ? usable : all; // quota info can be stale, so if everything looks empty still try
}

/**
 * Runs the search with each credential in order. Runs that fail because the token is out of
 * quota are retried with the next token; everything else is kept.
 *
 * params.coverage    what earlier searches already covered; those parts are skipped or narrowed to newer postings
 * params.onResults   (group, jobs) as jobs arrive, while runs are still going
 * params.onCovered   (entries, at) when a run finished cleanly, so the caller can remember what it covered
 * params.signal      an AbortSignal: when it aborts, running runs are ended and no new ones start
 */
export async function searchJobs({ order, params, onLog = () => {}, onStep }) {
  if (!order.length) throw new Error("Add a token for the selected provider first.");
  const windowKey = params.windowKey || "week";
  const signal = params.signal;
  const startedAt = Date.now();
  const plan = planRequests(buildGroups(params), { coverage: params.coverage, windowKey, now: startedAt });
  const counts = { skippedUrls: plan.skippedUrls, narrowedUrls: plan.narrowedUrls, totalUrls: plan.totalUrls, urlSeconds: plan.urlSeconds };
  if (!Object.keys(plan.groups).length) {
    onLog("Everything was searched recently. Nothing new to fetch.");
    return { raw: {}, used: [], failed: [], costUsd: null, upToDate: true, ...counts };
  }
  let pending = plan.groups;
  const raw = {};
  const used = [];
  let costUsd = 0;
  let hasCost = false;

  for (let i = 0; i < order.length && !signal?.aborted; i++) {
    const { providerId, account, token, label } = order[i];
    const provider = getProvider(providerId);
    const quotaHit = {};
    onLog(`${label}: running ${Object.keys(pending).length} run(s) (${windowKey} window)...`);

    await provider.runGroups(
      pending,
      windowKey,
      token,
      (r) => {
        if (r.stopped) {
          if (typeof r.costUsd === "number") {
            costUsd += r.costUsd;
            hasCost = true;
          }
          onLog(`${r.name}: stopped`);
          return;
        }
        if (r.quota) {
          quotaHit[r.name] = pending[r.name];
          onLog(`${label}: no quota left for ${r.name}`);
          return;
        }
        raw[r.name] = r.items;
        params.onResults?.(r.name, r.items); // already-arrived jobs are ignored there, this only fills any gap
        // a run that stopped early, or hit the group's per-search ceiling, may have missed postings: do not count it as covered
        const groupLimit = pending[r.name].limit * Math.max(1, pending[r.name].urls?.length || 1);
        if (r.status === "SUCCEEDED" && r.items.length < groupLimit) {
          params.onCovered?.(plan.tracking[r.name], startedAt);
        }
        if (typeof r.costUsd === "number") {
          costUsd += r.costUsd;
          hasCost = true;
        }
        onLog(`${r.name}: ${r.items.length} items, ${r.note}`);
      },
      onStep,
      (name, jobs) => params.onResults?.(name, jobs),
      signal,
      account,
    );

    used.push(label);
    if (signal?.aborted) break;
    pending = quotaHit;
    if (!Object.keys(pending).length) break;
    if (i < order.length - 1) onLog(`${label} is out of quota. Switching to the next token...`);
  }

  const stopped = !!signal?.aborted;
  return { raw, used, failed: stopped ? [] : Object.keys(pending), costUsd: hasCost ? costUsd : null, upToDate: false, stopped, ...counts };
}