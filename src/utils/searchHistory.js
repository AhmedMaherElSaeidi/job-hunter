import { WINDOWS } from "../constants/providerConstants.js";
import { DEFAULT_SEARCH, REGIONS, WORK_MODE } from "../constants/searchConstants.js";

export const MAX_HISTORY_ENTRIES = 20;

const VALID_REGION_IDS = new Set(REGIONS.map((r) => r.id));
const VALID_WORK_MODES = new Set(Object.values(WORK_MODE));
const VALID_WINDOWS = new Set(Object.keys(WINDOWS));

const cleanStringList = (arr, limit = 100) => {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, 120);
    const low = trimmed.toLowerCase();
    if (!trimmed || seen.has(low)) continue;
    seen.add(low);
    out.push(trimmed);
    if (out.length >= limit) break;
  }
  return out;
};

const cleanRegionCountries = (raw, regions) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const regionSet = new Set(regions);
  const out = {};
  for (const [id, list] of Object.entries(raw)) {
    if (!regionSet.has(id) || !Array.isArray(list)) continue;
    const region = REGIONS.find((r) => r.id === id);
    if (!region) continue;
    const allowed = new Set(region.countries);
    const kept = cleanStringList(list, 100).filter((c) => allowed.has(c));
    if (kept.length && kept.length < region.countries.length) out[id] = kept;
  }
  return out;
};

/** Normalizes a saved search combination from localStorage or an imported env file. */
export function normalizeHistoryEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const customTitles = cleanStringList(raw.customTitles, 50);
  const cvOff = cleanStringList(raw.cvOff, 50);
  const titles = cleanStringList(raw.titles?.length ? raw.titles : customTitles, 50);
  const regions = cleanStringList(raw.regions, 30).filter((id) => VALID_REGION_IDS.has(id));
  const regionCountries = cleanRegionCountries(raw.regionCountries, regions);
  const extraCountries = cleanStringList(raw.extraCountries, 50);

  if (!titles.length && !regions.length && !extraCountries.length) return null;

  const windowKey = VALID_WINDOWS.has(raw.windowKey) ? raw.windowKey : DEFAULT_SEARCH.windowKey;
  const mode = VALID_WORK_MODES.has(raw.mode) ? raw.mode : DEFAULT_SEARCH.mode;
  const onlyNew = typeof raw.onlyNew === "boolean" ? raw.onlyNew : DEFAULT_SEARCH.onlyNew;
  const limitRaw = Number(raw.limitPerQuery);
  const limitPerQuery = Number.isFinite(limitRaw)
    ? Math.min(1000, Math.max(1, Math.round(limitRaw)))
    : DEFAULT_SEARCH.limitPerQuery;
  const at = Number.isFinite(raw.at) && raw.at > 0 ? raw.at : Date.now();
  const providerId = typeof raw.providerId === "string" ? raw.providerId.trim().slice(0, 40) : "";

  const normalized = {
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : `${at}-${Math.random().toString(36).slice(2, 7)}`,
    at,
    titles,
    customTitles,
    cvOff,
    regions,
    regionCountries,
    extraCountries,
    windowKey,
    mode,
    onlyNew,
    limitPerQuery,
    ...(providerId ? { providerId } : {}),
  };
  return normalized;
}

/** Stable key for deduplicating identical search combinations. */
export function historySignature(entry) {
  const sorted = (arr) => [...(arr || [])].map((s) => s.toLowerCase()).sort();
  const rc = Object.keys(entry.regionCountries || {})
    .sort()
    .map((k) => [k, sorted(entry.regionCountries[k])]);
  return JSON.stringify({
    t: sorted(entry.titles),
    r: [...(entry.regions || [])].sort(),
    rc,
    e: sorted(entry.extraCountries),
    w: entry.windowKey,
    m: entry.mode,
    n: !!entry.onlyNew,
    l: entry.limitPerQuery,
  });
}

/** Builds a history entry from the active search state when a search starts. */
export function buildHistoryEntry({ search, titles, providerId, at = Date.now() }) {
  return normalizeHistoryEntry({
    id: `${at}`,
    at,
    titles,
    customTitles: search.customTitles,
    cvOff: search.cvOff,
    regions: search.regions,
    regionCountries: search.regionCountries,
    extraCountries: search.extraCountries,
    windowKey: search.windowKey,
    mode: search.mode,
    onlyNew: search.onlyNew,
    limitPerQuery: search.limitPerQuery,
    providerId,
  });
}

/** Merges incoming history entries into existing ones, keeping the newest entry per combination. */
export function mergeHistoryLists(existing = [], incoming = []) {
  const bySig = new Map();
  let added = 0;

  for (const item of existing) {
    const norm = normalizeHistoryEntry(item);
    if (!norm) continue;
    const sig = historySignature(norm);
    const prev = bySig.get(sig);
    if (!prev || norm.at > prev.at) bySig.set(sig, norm);
  }

  for (const item of incoming) {
    const norm = normalizeHistoryEntry(item);
    if (!norm) continue;
    const sig = historySignature(norm);
    const prev = bySig.get(sig);
    if (!prev) {
      bySig.set(sig, norm);
      added++;
    } else if (norm.at > prev.at) {
      bySig.set(sig, norm);
    }
  }

  const list = [...bySig.values()]
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_HISTORY_ENTRIES);

  return { list, added };
}
