import { WORK_MODE, WORK_TYPE_PARAM } from "../../constants/searchConstants";
import { ProviderError, looksLikeQuota } from "./errors";

const MAX_WINDOW_SECONDS = 90 * 24 * 3600;
const MAX_QUERIES_PER_RUN = 20;
const DEFAULT_LIMIT_PER_QUERY = 250;
const TERMINAL = ["succeeded", "partial", "failed", "cancelled"];

const sleep = (ms, signal) =>
  new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });

const chunk = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

function normalizeBaseUrl(apiUrl) {
  const base = String(apiUrl || "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("Enter the RoleRadar API URL first.");
  if (!/^https?:\/\//i.test(base)) throw new Error("API URL must start with http:// or https://.");
  return base;
}

async function api(baseUrl, token, path, options = {}) {
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) };
  const clean = String(token || "").trim();
  if (clean) headers.Authorization = `Bearer ${clean}`;

  let res;
  try {
    res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ProviderError(`Could not reach ${baseUrl}. Check the API URL and CORS settings.`);
  }

  if (!res.ok) {
    const rawText = await res.text().catch(() => "");
    let detail = rawText.slice(0, 200);
    try {
      const body = JSON.parse(rawText);
      if (body?.detail || body?.message) detail = body.detail || body.message;
    } catch {
      // keep rawText fallback
    }
    if (res.status === 401) throw new ProviderError(detail || "Invalid or missing API key (401).", { status: 401 });
    throw new ProviderError(`RoleRadar ${res.status}: ${detail || res.statusText}`, {
      status: res.status,
      quota: looksLikeQuota(res.status, detail),
    });
  }
  return res.json();
}

async function getSources(token, account) {
  const baseUrl = normalizeBaseUrl(account?.apiUrl);
  const sources = await api(baseUrl, token, "/v1/sources");
  return Array.isArray(sources) ? sources.map((s) => s?.label || s?.name).filter(Boolean) : [];
}

async function testConnection(token, account) {
  const list = await getSources(token, account);
  return {
    label: "",
    detail: list.length ? `Connected (${list.join(", ")})` : "Connected",
  };
}

/**
 * Builds { [targetId]: { urls, limit } } using synthetic HTTPS templates with {TPR}
 * so SearchPanel stats, coverage tracking, and "New jobs only" work identically to Apify.
 */
function buildGroups({ titles = [], targets = [], mode = WORK_MODE.ANY, limitPerQuery = DEFAULT_LIMIT_PER_QUERY }) {
  const clean = [...new Set(titles.map((t) => String(t).trim()).filter(Boolean))];
  if (!clean.length) return {};
  const limit = Math.min(1000, Math.max(1, Number(limitPerQuery) || DEFAULT_LIMIT_PER_QUERY));
  const workTypes = WORK_TYPE_PARAM[mode] || WORK_TYPE_PARAM[WORK_MODE.ANY];
  const groups = {};
  for (const target of targets) {
    const urls = [];
    for (const country of target.countries) {
      for (const title of clean) {
        urls.push(
          `https://roleradar.local/search?keywords=${encodeURIComponent(title)}` +
            `&location=${encodeURIComponent(country)}&f_TPR={TPR}&f_WT=${workTypes}`,
        );
      }
    }
    if (urls.length) groups[target.id] = { urls, limit };
  }
  return groups;
}

function parseTemplateRequests(urls = []) {
  let postedWithinSeconds = null;
  let wt = "";
  const queries = [];

  for (const rawUrl of urls) {
    try {
      const u = new URL(rawUrl);
      const keywords = (u.searchParams.get("keywords") || "").trim();
      const location = (u.searchParams.get("location") || "").trim();
      const tpr = u.searchParams.get("f_TPR") || "";
      wt = u.searchParams.get("f_WT") || wt;
      const secs = tpr.startsWith("r") ? Number(tpr.slice(1)) : NaN;
      if (Number.isFinite(secs) && secs >= 60) {
        const clamped = Math.min(MAX_WINDOW_SECONDS, Math.round(secs));
        postedWithinSeconds = postedWithinSeconds === null ? clamped : Math.max(postedWithinSeconds, clamped);
      }
      if (keywords) queries.push({ keywords, ...(location ? { location } : {}) });
    } catch {
      // ignore malformed template
    }
  }

  const workTypes = wt === "2" ? ["remote"] : wt === "1,3" ? ["onsite", "hybrid"] : [];
  return { queries, postedWithinSeconds, workTypes };
}

async function runSingleBatch(baseUrl, token, name, batchQueries, postedWithinSeconds, workTypes, limit, onProgress, onItems, signal) {
  const body = {
    queries: batchQueries,
    limitPerQuery: Math.min(1000, Math.max(1, limit || DEFAULT_LIMIT_PER_QUERY)),
    workTypes,
    fetchDetails: true,
    ...(postedWithinSeconds ? { postedWithinSeconds } : {}),
  };

  let run = await api(baseUrl, token, "/v1/searches", {
    method: "POST",
    body: JSON.stringify(body),
  });

  const collected = [];
  let seen = 0;

  const pull = async () => {
    let done = false;
    while (!done) {
      const page = await api(baseUrl, token, `/v1/searches/${run.id}/jobs?offset=${seen}&limit=500`);
      const items = (page?.items || []).filter((j) => j?.title || j?.link);
      seen += page?.count ?? items.length;
      if (items.length) {
        collected.push(...items);
        onItems?.(name, items);
      }
      done = !page?.items?.length || !!page?.done;
    }
  };

  const deadline = Date.now() + 900_000;
  while (!TERMINAL.includes(run.status) && !signal?.aborted && Date.now() < deadline) {
    await sleep(2500, signal);
    if (signal?.aborted) break;
    run = await api(baseUrl, token, `/v1/searches/${run.id}`);
    await pull().catch(() => {});
    onProgress({ status: String(run.status || "RUNNING").toUpperCase(), itemsCount: seen });
  }

  if (signal?.aborted && !TERMINAL.includes(run.status)) {
    try {
      run = await api(baseUrl, token, `/v1/searches/${run.id}`, { method: "DELETE" });
    } catch {
      // ignore if already finished
    }
    await pull().catch(() => {});
    return { items: collected, status: "STOPPED", stopped: true, errors: run?.errors || [] };
  }

  await pull();
  return {
    items: collected,
    status: run.status === "succeeded" ? "SUCCEEDED" : String(run.status || "FAILED").toUpperCase(),
    stopped: false,
    errors: run?.errors || [],
  };
}

async function runGroup(name, group, token, onProgress, onItems, signal, account) {
  const startedAt = Date.now();
  const baseUrl = normalizeBaseUrl(account?.apiUrl);
  const progress = (extra) =>
    onProgress?.({
      name,
      urlsCount: group.urls.length,
      status: "STARTING",
      costUsd: null,
      itemsCount: null,
      elapsedMs: Date.now() - startedAt,
      done: false,
      ...extra,
    });

  progress({ status: "STARTING", elapsedMs: 0 });
  try {
    const { queries, postedWithinSeconds, workTypes } = parseTemplateRequests(group.urls);
    const batches = chunk(queries, MAX_QUERIES_PER_RUN);
    const allItems = [];
    let finalStatus = "SUCCEEDED";
    let wasStopped = false;
    const errors = [];

    for (const batch of batches) {
      if (signal?.aborted) {
        wasStopped = true;
        finalStatus = "STOPPED";
        break;
      }
      const res = await runSingleBatch(
        baseUrl,
        token,
        name,
        batch,
        postedWithinSeconds,
        workTypes,
        group.limit,
        progress,
        onItems,
        signal,
      );
      allItems.push(...res.items);
      if (res.errors?.length) errors.push(...res.errors);
      if (res.stopped) {
        wasStopped = true;
        finalStatus = "STOPPED";
        break;
      }
      if (res.status !== "SUCCEEDED") finalStatus = res.status;
    }

    progress({ status: finalStatus, itemsCount: allItems.length, done: true });
    if (wasStopped) {
      return {
        name,
        items: [],
        note: "STOPPED",
        status: "STOPPED",
        costUsd: null,
        quota: false,
        stopped: true,
        elapsedMs: Date.now() - startedAt,
      };
    }

    const errText = errors.length ? ` (${errors[0].message})` : "";
    return {
      name,
      items: allItems,
      note: `${finalStatus}${errText}`,
      status: finalStatus,
      costUsd: null,
      quota: false,
      elapsedMs: Date.now() - startedAt,
    };
  } catch (e) {
    progress({ status: "ERROR", itemsCount: 0, error: e.message, done: true });
    return {
      name,
      items: [],
      note: `ERROR ${e.message}`,
      status: "ERROR",
      costUsd: null,
      quota: !!e.quota,
      elapsedMs: Date.now() - startedAt,
    };
  }
}

async function runGroups(groups, _windowKey, token, onGroup, onProgress, onItems, signal, account) {
  const entries = Object.entries(groups);
  for (const [name, g] of entries) {
    onProgress?.({
      name,
      urlsCount: g.urls.length,
      status: "QUEUED",
      costUsd: null,
      itemsCount: null,
      elapsedMs: 0,
      done: false,
    });
  }
  for (const [name, g] of entries) {
    if (signal?.aborted) break;
    onGroup(await runGroup(name, g, token, onProgress, onItems, signal, account));
  }
}

export default {
  id: "roleradar",
  label: "RoleRadar",
  beta: true,
  hasCustomEndpoint: true,
  tokenPlaceholder: "RoleRadar API key",
  testConnection,
  getSources,
  buildGroups,
  runGroups,
};
