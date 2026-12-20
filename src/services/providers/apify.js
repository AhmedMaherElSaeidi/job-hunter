import { APIFY_ACTOR, APIFY_USD_PER_RESULT, FIELDS, MAX_PARALLEL_RUNS, WINDOWS } from "../../constants/providerConstants";
import { ProviderError, looksLikeQuota } from "./errors";
import { buildLinkedInGroups } from "./linkedinPlan";

const API = "https://api.apify.com/v2";
const TERMINAL = ["SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT"];
// Waits ms, or less when `signal` aborts (it resolves instead of rejecting, so callers just check signal.aborted).
const sleep = (ms, signal) =>
  new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });
const money = (n) => n.toFixed(n > 0 && n < 0.01 ? 4 : 3);

async function api(token, path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 200);
    throw new ProviderError(`Apify ${res.status}: ${text}`, {
      status: res.status,
      quota: looksLikeQuota(res.status, text),
    });
  }
  return res.json();
}

async function testConnection(token) {
  const clean = (token || "").trim();
  if (!clean) throw new Error("Paste your Apify token first.");
  try {
    const { data } = await api(clean, "/users/me");
    return { label: data?.username ? `@${data.username}` : data?.email || "" };
  } catch (e) {
    if (e.status === 401) throw new Error("Invalid or expired Apify token (401).");
    throw e;
  }
}

/** Monthly usage of the account behind a token: { usedUsd, limitUsd, leftUsd, approxResults, resetsAt, username }. */
async function getQuota(token) {
  const clean = (token || "").trim();
  if (!clean) throw new Error("Paste your Apify token first.");
  try {
    // the account name is only for display, so a failure to read it never fails the quota check
    const [{ data }, me] = await Promise.all([api(clean, "/users/me/limits"), api(clean, "/users/me").catch(() => null)]);
    const limitUsd = data?.limits?.maxMonthlyUsageUsd;
    const usedUsd = data?.current?.monthlyUsageUsd;
    if (typeof limitUsd !== "number" || typeof usedUsd !== "number") throw new Error("Apify did not report usage for this token.");
    const leftUsd = Math.max(0, limitUsd - usedUsd);
    return {
      usedUsd,
      limitUsd,
      leftUsd,
      approxResults: Math.floor(leftUsd / APIFY_USD_PER_RESULT),
      resetsAt: data?.monthlyUsageCycle?.endAt || "",
      username: me?.data?.username || "",
    };
  } catch (e) {
    if (e.status === 401) throw new Error("Invalid or expired Apify token (401).");
    throw e;
  }
}

async function runGroup(name, { urls, limit }, windowKey, token, onProgress, onItems, signal) {
  const input = {
    urls: urls.map((u) => u.replace("{TPR}", WINDOWS[windowKey] || WINDOWS.week)),
    limitPerSource: limit,
    scrapeCompany: false,
    autoConvertToAiSearch: false,
  };
  const startedAt = Date.now();
  const costOf = (r) => (typeof r?.usageTotalUsd === "number" ? r.usageTotalUsd : null);
  const progress = (extra) =>
    onProgress?.({
      name,
      urlsCount: urls.length,
      costUsd: null,
      itemsCount: null,
      elapsedMs: Date.now() - startedAt,
      done: false,
      ...extra,
    });

  progress({ status: "STARTING", elapsedMs: 0 });
  try {
    let { data: run } = await api(token, `/acts/${APIFY_ACTOR}/runs`, {
      method: "POST",
      body: JSON.stringify(input),
    });
    progress({ status: run.status, costUsd: costOf(run) });

    // The dataset can be read while the run is still going, so jobs are handed on as they arrive.
    let seen = 0;
    const pull = async () => {
      try {
        const page = await api(token, `/datasets/${run.defaultDatasetId}/items?fields=${FIELDS.join(",")}&offset=${seen}`);
        seen += page.length;
        const jobs = page.filter((j) => j?.title || j?.link);
        if (jobs.length) onItems?.(name, jobs);
      } catch {
        // the full read after the run picks up anything this one missed
      }
    };

    const deadline = Date.now() + 900_000;
    while (!TERMINAL.includes(run.status) && !signal?.aborted && Date.now() < deadline) {
      await sleep(5000, signal);
      if (signal?.aborted) break;
      ({ data: run } = await api(token, `/actor-runs/${run.id}`));
      await pull();
      progress({ status: run.status, costUsd: costOf(run), itemsCount: seen });
    }

    // Stopped by the person: end the run on Apify so it stops spending, and keep the jobs it already produced.
    if (signal?.aborted && !TERMINAL.includes(run.status)) {
      try {
        ({ data: run } = await api(token, `/actor-runs/${run.id}/abort`, { method: "POST" }));
      } catch {
        // the run may have just finished; the jobs read below are kept either way
      }
      await pull();
      progress({ status: "STOPPED", costUsd: costOf(run), itemsCount: seen, done: true });
      return {
        name,
        items: [],
        note: "STOPPED",
        status: "STOPPED",
        costUsd: costOf(run),
        quota: false,
        stopped: true,
        elapsedMs: Date.now() - startedAt,
      };
    }

    const items = await api(
      token,
      `/datasets/${run.defaultDatasetId}/items?clean=true&fields=${FIELDS.join(",")}`,
    );
    const costUsd = costOf(run);
    let note = run.status;
    if (costUsd !== null) note += `, cost $${money(costUsd)}`;
    if (run.status !== "SUCCEEDED")
      note += " (partial results kept - check your Apify usage limit)";

    const quota =
      items.length === 0 &&
      ["FAILED", "ABORTED"].includes(run.status) &&
      /limit|quota|credit/i.test(run.statusMessage || "");

    progress({ status: run.status, costUsd, itemsCount: items.length, done: true });
    return {
      name,
      items,
      note,
      status: run.status,
      costUsd,
      quota,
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

/**
 * Runs groups with a small worker pool. onGroup(result) fires as each run finishes, onItems(name, jobs) as jobs arrive.
 * When `signal` aborts, running runs are ended on Apify and the groups still waiting are never started.
 */
async function runGroups(groups, windowKey, token, onGroup, onProgress, onItems, signal) {
  const queue = Object.entries(groups);
  for (const [name, g] of queue) {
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
  const worker = async () => {
    while (queue.length && !signal?.aborted) {
      const [name, g] = queue.shift();
      onGroup(await runGroup(name, g, windowKey, token, onProgress, onItems, signal));
    }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_RUNS, queue.length) }, worker));
}

export default {
  id: "apify",
  label: "Apify",
  tokenPlaceholder: "apify_api_...",
  testConnection,
  getQuota,
  buildGroups: buildLinkedInGroups,
  runGroups,
};