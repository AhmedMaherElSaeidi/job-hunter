import { getProvider } from "./providers";
import { activeTokens } from "./providers/tokens";

export const testProvider = (id, token) => getProvider(id).testConnection(token);

/** Search params -> run groups. Pass `groups` directly, or just `urls` (+ optional `limit`, `name`). */
export function buildGroups(params = {}) {
  if (params.groups && Object.keys(params.groups).length) return params.groups;
  const urls = (params.urls || []).map((u) => String(u).trim()).filter(Boolean);
  if (!urls.length) throw new Error("Add at least one search URL.");
  const limit = Number(params.limit) > 0 ? Number(params.limit) : 10;
  return { [params.name || "manual"]: { urls, limit } };
}

/**
 * Credentials to try, in order: the selected provider's tokens. Only the first token is used
 * unless the provider's "switch to the next token automatically" option is on.
 */
export function credentialOrder({ selectedId, accounts }) {
  const account = accounts[selectedId];
  const tokens = activeTokens(account);
  const label = getProvider(selectedId).label;
  return (account?.autoSwitch ? tokens : tokens.slice(0, 1)).map((token, i) => ({
    providerId: selectedId,
    token,
    label: `${label} token ${i + 1}`,
  }));
}

/**
 * Runs the search with each credential in order. Runs that fail because the token is out of
 * quota are retried with the next token; everything else is kept.
 */
export async function searchJobs({ order, params, onLog = () => {}, onStep }) {
  if (!order.length) throw new Error("Add a token for the selected provider first.");
  const windowKey = params.windowKey || "week";
  let pending = buildGroups(params);
  const raw = {};
  const used = [];
  let costUsd = 0;
  let hasCost = false;

  for (let i = 0; i < order.length; i++) {
    const { providerId, token, label } = order[i];
    const provider = getProvider(providerId);
    const quotaHit = {};
    onLog(`${label}: running ${Object.keys(pending).length} run(s) (${windowKey} window)...`);

    await provider.runGroups(
      pending,
      windowKey,
      token,
      (r) => {
        if (r.quota) {
          quotaHit[r.name] = pending[r.name];
          onLog(`${label}: no quota left for ${r.name}`);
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

    used.push(label);
    pending = quotaHit;
    if (!Object.keys(pending).length) break;
    if (i < order.length - 1) onLog(`${label} is out of quota. Switching to the next token...`);
  }

  return { raw, used, failed: Object.keys(pending), costUsd: hasCost ? costUsd : null };
}
