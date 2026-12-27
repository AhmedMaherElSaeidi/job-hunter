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

    return `${parts.join(". ")}.`;
}

/** Sidenav card: save/load job results as CSV, and save/load the tokens as a JSON env file. */
export default function DataTransfer() {
    const raw = useJobsStore((s) => s.raw);
    const searches = useJobsStore((s) => Object.keys(s.coverage).length); // searches already run, saved with the tokens
    const running = useSearchStore((s) => s.running);
    const accounts = useProviderStore((s) => s.accounts);
    const selectedId = useProviderStore((s) => s.selectedId);
    const jobsRef = useRef(null);
    const envRef = useRef(null);
    const [message, setMessage] = useState(null); // { ok, text }

    const jobs = countJobs(raw);

    const downloadCsv = () => {
        downloadBlob(new Blob([rawToCsv(raw)], { type: "text/csv;charset=utf-8" }), `huntly-jobs-${now()}.csv`);
        setMessage({ ok: true, text: `Downloaded ${plural(jobs, "job")}.` });
    };

    /** Reads the picked file, hands its text to `load`, and reports the outcome. */
    const readFile = (maxBytes, load) => async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // lets the same file be picked again
        if (!file) return;
        try {
            if (file.size > maxBytes) throw new Error(`This file is larger than ${Math.round(maxBytes / 1048576)} MB.`);
            setMessage({ ok: true, text: load(await file.text(), file.name) });
        } catch (err) {
            setMessage({ ok: false, text: err?.message || "Could not read this file." });
        }
    };

    const downloadEnv = () => {
        const json = JSON.stringify(buildEnv({ selectedId, accounts, coverage: useJobsStore.getState().coverage }), null, 2);
        downloadBlob(new Blob([json], { type: "application/json" }), `huntly-env-${now()}.json`);
        setMessage({ ok: true, text: searches ? `Env file downloaded, with ${plural(searches, "searched URL")}.` : "Env file downloaded." });
    };

    return (
        <Card icon="database" tour="data" title="Data" subtitle={jobs ? `${plural(jobs, "job")} in results` : "No results yet"}>
            <div className="field">
                <span>Job results (CSV / JSON)</span>
                <div className="data-actions">
                    <button type="button" className="btn soft" disabled={!jobs} onClick={downloadCsv}>
                        <Icon name="download" />
                        Download
                    </button>
                    <button type="button" className="btn soft" disabled={running} onClick={() => jobsRef.current?.click()} title="Upload jobs from a CSV or JSON file">
                        <Icon name="upload" />
                        Upload
                    </button>
                </div>
                <input ref={jobsRef} type="file" accept=".csv,.json,text/csv,application/json" hidden onChange={readFile(MAX_JOBS_BYTES, loadJobsFile)} />
            </div>

            <div className="field">
                <span>Environment (JSON)</span>
                <div className="data-actions">
                    <button type="button" className="btn soft" disabled={!hasEnvTokens(accounts) && !searches} onClick={downloadEnv}>
                        <Icon name="download" />
                        Download
                    </button>
                    <button type="button" className="btn soft" onClick={() => envRef.current?.click()}>
                        <Icon name="upload" />
                        Upload
                    </button>
                </div>
                <input ref={envRef} type="file" accept=".json,application/json" hidden onChange={readFile(MAX_ENV_BYTES, loadEnv)} />
                <p className="note info"><Icon name="lock" />The file holds your tokens in plain text, plus which searches you already ran. Keep it private.</p>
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
