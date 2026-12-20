import { useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { PROVIDER_LIST, getProvider } from "../../../services/providers";
import "./ProviderSettings.scss";

const NO_RESULTS = {};

export default function ProviderSettings() {
    const selectedId = useProviderStore((s) => s.selectedId);
    const account = useProviderStore((s) => s.accounts[s.selectedId]);
    const results = useProviderStore((s) => s.results[s.selectedId]) || NO_RESULTS;
    const testing = useProviderStore((s) => !!s.testing[s.selectedId]);
    const { select, addToken, setToken, removeToken, setRemember, setAutoSwitch, testConnection } =
        useProviderStore.getState();

    const provider = getProvider(selectedId);
    const [visible, setVisible] = useState({}); // { [tokenId]: true } while a token is shown in clear text

    const filled = account.tokens.filter((t) => t.value.trim());
    const tested = filled.filter((t) => results[t.id]);
    const working = tested.filter((t) => results[t.id].ok).length;
    const multiple = account.tokens.length > 1;

    return (
        <Card
            icon="lock"
            tour="provider"
            title="Job data provider"
            subtitle={
                filled.length
                    ? `${filled.length} ${provider.label} token${filled.length > 1 ? "s" : ""} set`
                    : `Paste your ${provider.label} token`
            }
        >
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

            <div className="field">
                <span>{provider.label} tokens</span>
                <ul className="token-list">
                    {account.tokens.map((t, i) => {
                        const result = results[t.id];
                        const shown = !!visible[t.id];
                        return (
                            <li key={t.id} className="token-item">
                                <div className="token-row">
                                    <span className="input-wrap">
                                        <input
                                            type={shown ? "text" : "password"}
                                            value={t.value}
                                            onChange={(e) => setToken(selectedId, t.id, e.target.value)}
                                            placeholder={provider.tokenPlaceholder}
                                            aria-label={`${provider.label} token ${i + 1}${i === 0 ? " (primary)" : ""}`}
                                            autoComplete="off"
                                            spellCheck={false}
                                        />
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            aria-label={shown ? "Hide token" : "Show token"}
                                            onClick={() => setVisible((v) => ({ ...v, [t.id]: !v[t.id] }))}
                                        >
                                            <Icon name={shown ? "eyeOff" : "eye"} />
                                        </button>
                                    </span>
                                    <button
                                        type="button"
                                        className="token-remove"
                                        aria-label={`Remove token ${i + 1}`}
                                        disabled={!multiple && !t.value}
                                        onClick={() => removeToken(selectedId, t.id)}
                                    >
                                        <Icon name="trash" />
                                    </button>
                                </div>
                                {result && (
                                    <p className={`token-status ${result.ok ? "ok" : "err"}`} role="status">
                                        <Icon name={result.ok ? "check" : "info"} />
                                        <span>{result.text}</span>
                                    </p>
                                )}
                            </li>
                        );
                    })}
                </ul>
                <button type="button" className="btn soft provider-wide" onClick={() => addToken(selectedId)}>
                    <Icon name="plusCircle" />
                    Add another token
                </button>
                {multiple && <p className="note">Tokens are tried in the order listed. The first one is the primary.</p>}
            </div>

            <label className="check">
                <input type="checkbox" checked={account.autoSwitch} onChange={(e) => setAutoSwitch(selectedId, e.target.checked)} />
                <span>Switch to the next token when one runs out of quota</span>
            </label>

            <label className="check">
                <input type="checkbox" checked={account.remember} onChange={(e) => setRemember(selectedId, e.target.checked)} />
                <span>Remember tokens on this browser</span>
            </label>
            {account.remember && (
                <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>
            )}

            <button
                type="button"
                className="btn soft provider-wide"
                disabled={testing || !filled.length}
                onClick={() => testConnection(selectedId)}
            >
                <Icon name={testing ? "bolt" : "check"} />
                {testing ? "Testing..." : filled.length > 1 ? `Test all ${filled.length} tokens` : "Test connection"}
            </button>

            {!testing && filled.length > 1 && tested.length === filled.length && (
                <p className={`provider-status ${working === filled.length ? "ok" : "err"}`} role="status">
                    <Icon name={working === filled.length ? "check" : "info"} />
                    <span>{working} of {filled.length} tokens working</span>
                </p>
            )}
        </Card>
    );
}
