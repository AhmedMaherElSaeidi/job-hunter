import { PROVIDER_LIST, getProvider } from "./providers";

export const testProvider = (id, token) => getProvider(id).testConnection(token);

/** Search params -> run groups. Pass `groups` directly, or just `urls` (+ optional `limit`, `name`). */
export function buildGroups(params = {}) {
  if (params.groups && Object.keys(params.groups).length) return params.groups;
  const urls = (params.urls || []).map((u) => String(u).trim()).filter(Boolean);
  if (!urls.length) throw new Error("Add at least one search URL.");
  const limit = Number(params.limit) > 0 ? Number(params.limit) : 10;
  return { [params.name || "manual"]: { urls, limit } };
}

/** Selected provider first, then (if fallback is on) every other provider that has a token. */
export function providerOrder({ selectedId, accounts, autoFallback }) {
  const has = (id) => !!(accounts[id]?.token || "").trim();
  const first = has(selectedId) ? [selectedId] : [];
  const rest = autoFallback
    ? PROVIDER_LIST.map((p) => p.id).filter((id) => id !== selectedId && has(id))
    : [];
  return [...first, ...rest];
}

/**
 * Runs the search on each provider in order. Runs that fail because the provider is out of
 * quota are retried on the next provider; everything else is kept.
 */
export async function searchJobs({ order, accounts, params, onLog = () => {}, onStep }) {
  if (!order.length) throw new Error("Add a token for the selected provider first.");
  const windowKey = params.windowKey || "week";
  let pending = buildGroups(params);
  const raw = {};
  const used = [];
  let costUsd = 0;
  let hasCost = false;

  for (let i = 0; i < order.length; i++) {
    const provider = getProvider(order[i]);
    const quotaHit = {};
    onLog(
      `${provider.label}: running ${Object.keys(pending).length} run(s) (${windowKey} window)...`,
    );

    await provider.runGroups(
      pending,
      windowKey,
      accounts[provider.id].token.trim(),
      (r) => {
        if (r.quota) {
          quotaHit[r.name] = pending[r.name];
          onLog(`${provider.label}: no quota left for ${r.name}`);
          return;
        }
        raw[r.name] = r.items;
        if (typeof r.costUsd === "number") {
          costUsd += r.costUsd;
          hasCost = true;
        }
        onLog(`${r.name}: ${r.items.length} items, ${r.note}`);
      },
      onStep,
    );

    used.push(provider.id);
    pending = quotaHit;
    if (!Object.keys(pending).length) break;
    if (i < order.length - 1) onLog(`${provider.label} is out of quota. Switching provider...`);
  }

  return { raw, used, failed: Object.keys(pending), costUsd: hasCost ? costUsd : null };
}
