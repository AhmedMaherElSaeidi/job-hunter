import { useProviderStore } from "../hooks/useProviderStore";
import { PROVIDER_LIST } from "../services/providers";
import { activeTokens, newToken } from "../services/providers/tokens";
import { TPR } from "./searchCoverage";
import { MAX_HISTORY_ENTRIES, mergeHistoryLists } from "./searchHistory";

const MAX_TOKENS_PER_PROVIDER = 50;
const MAX_TOKEN_LENGTH = 500;
const MAX_COVERAGE_ENTRIES = 5000;
const MAX_TEMPLATE_LENGTH = 2000;
const DAY_MS = 86_400_000;

/**
 * Tokens the person has typed in, per provider, plus which searches were already run (`coverage`,
 * from the jobs store), as a plain object ready for JSON.stringify.
 */
export function buildEnv({ selectedId, accounts, coverage = {}, searchHistory = [] }) {
  const providers = {};
  for (const { id } of PROVIDER_LIST) {
    const acc = accounts[id];
    const tokens = activeTokens(acc);
    const name = typeof acc?.name === "string" ? acc.name.trim() : "";
    const apiUrl = typeof acc?.apiUrl === "string" ? acc.apiUrl.trim() : "";
    if (tokens.length || name || apiUrl) {
      providers[id] = {
        ...(name ? { name } : {}),
        ...(apiUrl ? { apiUrl } : {}),
        autoSwitch: !!acc?.autoSwitch,
        tokens,
      };
    }
  }
  const env = { app: "huntly", version: 1, exportedAt: new Date().toISOString(), selectedProvider: selectedId, providers };
  if (Object.keys(coverage).length) env.coverage = coverage;
  const cleanHistory = mergeHistoryLists([], searchHistory).list;
  if (cleanHistory.length) env.searchHistory = cleanHistory;
  return env;
}

export const hasEnvTokens = (accounts) =>
  PROVIDER_LIST.some(({ id }) => activeTokens(accounts[id]).length > 0 || !!accounts[id]?.name?.trim() || !!accounts[id]?.apiUrl?.trim());

/**
 * The coverage entries of a file that can be trusted: { [searchUrlTemplate]: { from, to } } in ms.
 * A range in the future would make searches look finished forever, so it is dropped with the other bad ones.
 */
function parseCoverage(value) {
  const out = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  const latest = Date.now() + DAY_MS;
  let kept = 0;
  for (const [template, range] of Object.entries(value)) {
    if (kept >= MAX_COVERAGE_ENTRIES) break;
    if (template.length > MAX_TEMPLATE_LENGTH || !template.startsWith("https://") || !template.includes(TPR)) continue;
    const { from, to } = range && typeof range === "object" ? range : {};
    if (!Number.isFinite(from) || !Number.isFinite(to) || from <= 0 || from > to || to > latest) continue;
    out[template] = { from, to };
    kept++;
  }
  return out;
}

/** Env JSON text -> { selectedProvider, providers: { [id]: { tokens, autoSwitch } }, coverage }. Throws a readable Error on a bad file. */
export function parseEnv(text) {
  let data;
  try {
    data = JSON.parse(String(text || "").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("This is not a valid JSON file.");
  }
  if (!data || typeof data !== "object" || (!data.providers && !data.coverage && !data.searchHistory)) {
    throw new Error("This does not look like a Huntly env file: it has no providers, coverage, or search history section.");
  }

  const known = new Set(PROVIDER_LIST.map((p) => p.id));
  const providers = {};
  let ignored = 0;
  for (const [rawId, entry] of Object.entries(data.providers && typeof data.providers === "object" ? data.providers : {})) {
    const id = rawId === "other" ? "roleradar" : rawId;
    if (!known.has(id)) {
      ignored++;
      continue;
    }
    const list = Array.isArray(entry?.tokens) ? entry.tokens : [];
    const tokens = [...new Set(list.filter((t) => typeof t === "string").map((t) => t.trim()))]
      .filter((t) => t && t.length <= MAX_TOKEN_LENGTH)
      .slice(0, MAX_TOKENS_PER_PROVIDER);
    const name = typeof entry?.name === "string" ? entry.name.trim().slice(0, 120) : undefined;
    const apiUrl = typeof entry?.apiUrl === "string" ? entry.apiUrl.trim().slice(0, MAX_TEMPLATE_LENGTH) : undefined;
    if (tokens.length || name || apiUrl) {
      providers[id] = {
        tokens,
        ...(name ? { name } : {}),
        ...(apiUrl ? { apiUrl } : {}),
        autoSwitch: typeof entry.autoSwitch === "boolean" ? entry.autoSwitch : undefined,
      };
    }
  }
  const coverage = parseCoverage(data.coverage);
  const searchHistory = Array.isArray(data.searchHistory)
    ? mergeHistoryLists([], data.searchHistory.slice(0, MAX_HISTORY_ENTRIES * 2)).list
    : [];
  if (!Object.keys(providers).length && !Object.keys(coverage).length && !searchHistory.length) {
    throw new Error(ignored ? "None of the providers in this file are available here." : "No tokens, searched coverage, or search history found in this file.");
  }
  const sel = data.selectedProvider === "other" ? "roleradar" : data.selectedProvider;
  return { selectedProvider: known.has(sel) ? sel : null, providers, coverage, searchHistory };
}

/** Adds the file's tokens to the provider store. Tokens that are already there are kept once. Returns { added, skipped }. */
export function applyEnv({ selectedProvider, providers }) {
  const state = useProviderStore.getState();
  const accounts = { ...state.accounts };
  let added = 0;
  let skipped = 0;

  for (const [id, { tokens, name, apiUrl, autoSwitch }] of Object.entries(providers)) {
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
    accounts[id] = {
      ...account,
      tokens: rows.length ? rows : [newToken()],
      ...(name !== undefined ? { name } : {}),
      ...(apiUrl !== undefined ? { apiUrl } : {}),
      ...(autoSwitch === undefined ? {} : { autoSwitch }),
    };
  }

  useProviderStore.setState({ accounts, ...(selectedProvider ? { selectedId: selectedProvider } : {}) });
  return { added, skipped };
}
