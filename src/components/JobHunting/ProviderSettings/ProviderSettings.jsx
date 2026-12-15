import { useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { PROVIDER_LIST, getProvider } from "../../../services/providers";
import "./ProviderSettings.scss";

export default function ProviderSettings() {
    const selectedId = useProviderStore((s) => s.selectedId);
    const autoFallback = useProviderStore((s) => s.autoFallback);
    const account = useProviderStore((s) => s.accounts[s.selectedId]) || { token: "", remember: false };
    const status = useProviderStore((s) => s.status[s.selectedId]);
    const testing = useProviderStore((s) => !!s.testing[s.selectedId]);
    const searching = useProviderStore((s) => s.searching);
    const lastSearch = useProviderStore((s) => s.lastSearch);
    const log = useProviderStore((s) => s.log);
    const { select, setToken, setRemember, setAutoFallback, testConnection, search } = useProviderStore.getState();

    const provider = getProvider(selectedId);
    const [show, setShow] = useState(false);
    const [url, setUrl] = useState("");
    const [limit, setLimit] = useState(10);
    const [windowKey, setWindowKey] = useState("week");

    const total = lastSearch ? Object.values(lastSearch.raw).reduce((n, items) => n + items.length, 0) : 0;
    const hasToken = !!account.token.trim();

    return (
        <Card
            icon="lock"
            title="Job data provider"
            subtitle={hasToken ? `${provider.label} token set` : `Paste your ${provider.label} token`}
        >
            {PROVIDER_LIST.length > 1 && (
                <div className="field">
                    <label htmlFor="provider-select">Provider</label>
                    <span className="input-wrap">
                        <select id="provider-select" value={selectedId} onChange={(e) => select(e.target.value)}>
                            {PROVIDER_LIST.map((p) => (
                                <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                        </select>
                        <Icon name="chevron" className="trail" />
                    </span>
                </div>
            )}

            <div className="field">
                <label htmlFor="provider-token">{provider.label} token</label>
                <span className="input-wrap">
                    <input
                        id="provider-token"
                        type={show ? "text" : "password"}
                        value={account.token}
                        onChange={(e) => setToken(selectedId, e.target.value)}
                        placeholder={provider.tokenPlaceholder}
                        autoComplete="off"
                    />
                    <button type="button" className="icon-btn" aria-label={show ? "Hide token" : "Show token"} onClick={() => setShow(!show)}>
                        <Icon name={show ? "eyeOff" : "eye"} />
                    </button>
                </span>
            </div>

            <label className="check">
                <input type="checkbox" checked={account.remember} onChange={(e) => setRemember(selectedId, e.target.checked)} />
                <span>Remember on this browser</span>
            </label>
            {account.remember && (
                <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>
            )}

            <label className="check">
                <input type="checkbox" checked={autoFallback} onChange={(e) => setAutoFallback(e.target.checked)} />
                <span>Switch to another provider when quota runs out</span>
            </label>

            <button type="button" className="btn soft provider-wide" disabled={testing || !hasToken} onClick={() => testConnection(selectedId)}>
                <Icon name={testing ? "bolt" : "check"} />
                {testing ? "Testing..." : "Test connection"}
            </button>

            {status && (
                <p className={`provider-status ${status.ok ? "ok" : "err"}`} role="status">
                    <Icon name={status.ok ? "check" : "info"} />
                    <span>{status.text}</span>
                </p>
            )}

            <details className="provider-test">
                <summary>Test search</summary>
                <div className="field">
                    <label htmlFor="ts-url">Search URL</label>
                    <input id="ts-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.linkedin.com/jobs/search/?keywords=react&f_TPR={TPR}" />
                </div>
                <div className="provider-grid">
                    <div className="field">
                        <label htmlFor="ts-limit">Max jobs</label>
                        <input id="ts-limit" type="number" min="1" max="100" value={limit} onChange={(e) => setLimit(e.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="ts-window">Posted</label>
                        <span className="input-wrap">
                            <select id="ts-window" value={windowKey} onChange={(e) => setWindowKey(e.target.value)}>
                                {Object.entries(WINDOW_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>{label}</option>
                                ))}
                            </select>
                            <Icon name="chevron" className="trail" />
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    className="btn soft provider-wide"
                    disabled={searching || !hasToken || !url.trim()}
                    onClick={() => search({ urls: [url], limit, windowKey })}
                >
                    <Icon name={searching ? "bolt" : "play"} />
                    {searching ? "Searching..." : "Run test search"}
                </button>
                {lastSearch && (
                    <p className="note info">
                        <Icon name="info" />
                        {total} items via {lastSearch.used.map((id) => getProvider(id).label).join(" → ")}
                        {lastSearch.failed.length ? `, ${lastSearch.failed.length} run(s) failed` : ""}
                        {typeof lastSearch.costUsd === "number" ? `, $${lastSearch.costUsd.toFixed(3)}` : ""}.
                    </p>
                )}
                {log.length > 0 && <pre className="provider-log">{log.join("\n")}</pre>}
            </details>
        </Card>
    );
}