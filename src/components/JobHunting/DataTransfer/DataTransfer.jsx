import { useRef, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useJobsStore } from "../../../hooks/useJobsStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { downloadBlob, now } from "../../../utils/download";
import { applyEnv, buildEnv, hasEnvTokens, parseEnv } from "../../../utils/envExport";
import { countJobs, csvToRaw, jsonToRaw, rawToCsv } from "../../../utils/jobsCsv";
import "./DataTransfer.scss";

const MAX_JOBS_BYTES = 50 * 1024 * 1024;
const MAX_ENV_BYTES = 1024 * 1024;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Adds a CSV or JSON file's jobs to the results, skipping ones already there. Returns the message to show. */
function loadJobsFile(text, name) {
    const trimmed = String(text || "").trimStart();
    const isJson = name.toLowerCase().endsWith(".json") || trimmed.startsWith("[") || trimmed.startsWith("{");
    const { raw, count } = isJson ? jsonToRaw(text) : csvToRaw(text);
    const { added, duplicates } = useJobsStore.getState().addRaw(raw);
    if (!added) return `No new jobs: all ${plural(count, "job")} in ${name} are already in the results.`;
    return `Added ${plural(added, "new job")} from ${name}${duplicates ? `, ${duplicates} already in the results` : ""}.`;
}

/** Adds an env file's tokens to the provider store and its searched coverage to the jobs store. Returns the message to show. */
function loadEnv(text) {
    const env = parseEnv(text);
    const parts = [];

    if (Object.keys(env.providers).length) {
        const { added, skipped } = applyEnv(env);
        if (added || skipped) {
            parts.push(added ? `Added ${plural(added, "token")}${skipped ? `, ${skipped} already added` : ""}` : `No new tokens: ${plural(skipped, "token")} already added`);
        } else {
            parts.push("Updated provider settings");
        }
    }

    if (Object.keys(env.coverage).length) {
        const { updated, unchanged } = useJobsStore.getState().addCoverage(env.coverage);
        parts.push(updated ? `Remembered ${plural(updated, "searched URL")}${unchanged ? `, ${unchanged} already known` : ""}` : `No new searches: ${plural(unchanged, "searched URL")} already known`);
        // Coverage says "these searches were done", so without their jobs a repeat search would skip them and find nothing.
        if (updated && !countJobs(useJobsStore.getState().raw)) parts.push("Load the matching jobs CSV too, or Only fetch new jobs will skip searches whose jobs are missing here");
    }

    if (env.searchHistory?.length) {
        const { added, total } = useSearchStore.getState().addHistory(env.searchHistory);
        const skipped = total - added;
        parts.push(
            added
                ? `Loaded ${plural(added, "search preset")}${skipped ? `, ${skipped} already saved` : ""}`
                : `No new search presets: ${plural(skipped, "preset")} already saved`,
        );
    }

    return `${parts.join(". ")}.`;
}

function ClearButton({ label, disabled, confirming, onAsk, onConfirm, onCancel }) {
    if (confirming) {
        return (
            <span className="data-confirm" role="group" aria-label={`Confirm clear ${label}`}>
                <span>Clear?</span>
                <button type="button" className="data-confirm-yes" onClick={onConfirm}>Yes</button>
                <button type="button" className="data-confirm-no" onClick={onCancel}>No</button>
            </span>
        );
    }
    return (
        <button
            type="button"
            className="data-clear-btn"
            disabled={disabled}
            onClick={onAsk}
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
        >
            <Icon name="trash" />
            <span>Clear</span>
        </button>
    );
}

/** Sidenav card: save/load/clear job results and environment configuration. */
export default function DataTransfer() {
    const raw = useJobsStore((s) => s.raw);
    const searches = useJobsStore((s) => Object.keys(s.coverage).length);
    const historyCount = useSearchStore((s) => s.history.length);
    const running = useSearchStore((s) => s.running);
    const accounts = useProviderStore((s) => s.accounts);
    const selectedId = useProviderStore((s) => s.selectedId);
    const jobsRef = useRef(null);
    const envRef = useRef(null);
    const [message, setMessage] = useState(null); // { ok, text }
    const [confirming, setConfirming] = useState(null); // "jobs" | "env" | null

    const jobs = countJobs(raw);
    const hasEnv = hasEnvTokens(accounts) || searches > 0 || historyCount > 0;

    const downloadCsv = () => {
        downloadBlob(new Blob([rawToCsv(raw)], { type: "text/csv;charset=utf-8" }), `huntly-jobs-${now()}.csv`);
        setMessage({ ok: true, text: `Downloaded ${plural(jobs, "job")}.` });
    };

    const readFile = (maxBytes, load) => async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
            if (file.size > maxBytes) throw new Error(`This file is larger than ${Math.round(maxBytes / 1048576)} MB.`);
            setMessage({ ok: true, text: load(await file.text(), file.name) });
        } catch (err) {
            setMessage({ ok: false, text: err?.message || "Could not read this file." });
        }
    };

    const downloadEnv = () => {
        const searchHistory = useSearchStore.getState().history;
        const json = JSON.stringify(
            buildEnv({ selectedId, accounts, coverage: useJobsStore.getState().coverage, searchHistory }),
            null,
            2,
        );
        downloadBlob(new Blob([json], { type: "application/json" }), `huntly-env-${now()}.json`);
        const extras = [
            searches ? plural(searches, "searched URL") : "",
            searchHistory.length ? plural(searchHistory.length, "search preset") : "",
        ].filter(Boolean);
        setMessage({ ok: true, text: extras.length ? `Env file downloaded, with ${extras.join(" and ")}.` : "Env file downloaded." });
    };

    const clearJobs = () => {
        useJobsStore.getState().clear();
        setConfirming(null);
        setMessage({ ok: true, text: "Cleared all job results." });
    };

    const clearEnv = () => {
        useProviderStore.getState().clear();
        useJobsStore.getState().clearCoverage();
        useSearchStore.getState().clearHistory();
        setConfirming(null);
        setMessage({ ok: true, text: "Cleared environment tokens, endpoints, and search history." });
    };

    return (
        <Card icon="database" tour="data" title="Data" subtitle={jobs ? `${plural(jobs, "job")} in results` : "No results yet"}>
            <div className="data-group">
                <div className="data-group-head">
                    <div className="data-group-title">
                        <span>Job results</span>
                        <small>{jobs ? `${jobs.toLocaleString()} saved` : "CSV / JSON"}</small>
                    </div>
                    <ClearButton
                        label="job results"
                        disabled={running || !jobs}
                        confirming={confirming === "jobs"}
                        onAsk={() => setConfirming("jobs")}
                        onConfirm={clearJobs}
                        onCancel={() => setConfirming(null)}
                    />
                </div>
                <div className="data-actions">
                    <button type="button" className="btn soft sm" disabled={!jobs} onClick={downloadCsv}>
                        <Icon name="download" />
                        Download
                    </button>
                    <button type="button" className="btn soft sm" disabled={running} onClick={() => jobsRef.current?.click()} title="Upload jobs from a CSV or JSON file">
                        <Icon name="upload" />
                        Upload
                    </button>
                </div>
                <input ref={jobsRef} type="file" accept=".csv,.json,text/csv,application/json" hidden onChange={readFile(MAX_JOBS_BYTES, loadJobsFile)} />
            </div>

            <div className="data-group">
                <div className="data-group-head">
                    <div className="data-group-title">
                        <span>Environment</span>
                        <small>{[searches ? `${searches} searches` : "", historyCount ? `${historyCount} presets` : ""].filter(Boolean).join(" · ") || "JSON"}</small>
                    </div>
                    <ClearButton
                        label="environment"
                        disabled={running || !hasEnv}
                        confirming={confirming === "env"}
                        onAsk={() => setConfirming("env")}
                        onConfirm={clearEnv}
                        onCancel={() => setConfirming(null)}
                    />
                </div>
                <div className="data-actions">
                    <button type="button" className="btn soft sm" disabled={!hasEnv} onClick={downloadEnv}>
                        <Icon name="download" />
                        Download
                    </button>
                    <button type="button" className="btn soft sm" disabled={running} onClick={() => envRef.current?.click()}>
                        <Icon name="upload" />
                        Upload
                    </button>
                </div>
                <input ref={envRef} type="file" accept=".json,application/json" hidden onChange={readFile(MAX_ENV_BYTES, loadEnv)} />
                <p className="data-note">
                    <Icon name="lock" />
                    <span>Holds tokens &amp; searched URLs in plain text. Keep private.</span>
                </p>
            </div>

            {message && (
                <p className={`data-status ${message.ok ? "ok" : "err"}`} role="status">
                    <Icon name={message.ok ? "check" : "info"} />
                    <span>{message.text}</span>
                </p>
            )}
        </Card>
    );
}
