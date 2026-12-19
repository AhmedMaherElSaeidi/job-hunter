import { useProviderStore } from "../hooks/useProviderStore";
import { PROVIDER_LIST } from "../services/providers";
import { activeTokens, newToken } from "../services/providers/tokens";

const MAX_TOKENS_PER_PROVIDER = 50;
const MAX_TOKEN_LENGTH = 500;

/** Tokens the person has typed in, per provider, as a plain object ready for JSON.stringify. */
export function buildEnv({ selectedId, accounts }) {
  const providers = {};
  for (const { id } of PROVIDER_LIST) {
    const tokens = activeTokens(accounts[id]);
    if (tokens.length) providers[id] = { autoSwitch: !!accounts[id].autoSwitch, tokens };
  }
  return { app: "huntly", version: 1, exportedAt: new Date().toISOString(), selectedProvider: selectedId, providers };
}

export const hasEnvTokens = (accounts) => PROVIDER_LIST.some(({ id }) => activeTokens(accounts[id]).length > 0);

/** Env JSON text -> { selectedProvider, providers: { [id]: { tokens, autoSwitch } } }. Throws a readable Error on a bad file. */
export function parseEnv(text) {
  let data;
  try {
    data = JSON.parse(String(text || "").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("This is not a valid JSON file.");
  }
  if (!data || typeof data.providers !== "object" || !data.providers) {
    throw new Error("This does not look like a Huntly env file: it has no providers section.");
  }

  const known = new Set(PROVIDER_LIST.map((p) => p.id));
  const providers = {};
  let ignored = 0;
  for (const [id, entry] of Object.entries(data.providers)) {
    if (!known.has(id)) {
      ignored++;
      continue;
    }
    const list = Array.isArray(entry?.tokens) ? entry.tokens : [];
    const tokens = [...new Set(list.filter((t) => typeof t === "string").map((t) => t.trim()))]
      .filter((t) => t && t.length <= MAX_TOKEN_LENGTH)
      .slice(0, MAX_TOKENS_PER_PROVIDER);
    if (tokens.length) providers[id] = { tokens, autoSwitch: typeof entry.autoSwitch === "boolean" ? entry.autoSwitch : undefined };
  }
  if (!Object.keys(providers).length) {
    throw new Error(ignored ? "None of the providers in this file are available here." : "No tokens found in this file.");
  }
  return { selectedProvider: known.has(data.selectedProvider) ? data.selectedProvider : null, providers };
}

/** Adds the file's tokens to the provider store. Tokens that are already there are kept once. Returns { added, skipped }. */
export function applyEnv({ selectedProvider, providers }) {
  const state = useProviderStore.getState();
  const accounts = { ...state.accounts };
  let added = 0;
  let skipped = 0;

  for (const [id, { tokens, autoSwitch }] of Object.entries(providers)) {
    const account = accounts[id];
    const have = new Set(activeTokens(account));
    const rows = account.tokens.filter((t) => t.value.trim()); // drops the empty placeholder row
    for (const value of tokens) {
      if (have.has(value)) {
        skipped++;
        continue;
      }
      have.add(value);
      rows.push(newToken(value));
      added++;
    }
    accounts[id] = { ...account, tokens: rows.length ? rows : [newToken()], ...(autoSwitch === undefined ? {} : { autoSwitch }) };
  }

  useProviderStore.setState({ accounts, ...(selectedProvider ? { selectedId: selectedProvider } : {}) });
  return { added, skipped };
}
