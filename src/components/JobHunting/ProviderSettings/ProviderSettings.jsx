import { useEffect, useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { PROVIDER_LIST, getProvider } from "../../../services/providers";
import { resetText, shortResetText } from "../../../utils/quotaFormat";
import "./ProviderSettings.scss";

const NO_RESULTS = {};

function tokenSummary(value, tokenQuota) {
    if (tokenQuota?.state === "ok") {
        return tokenQuota.leftUsd <= 0
            ? { text: "No quota", tone: "warn" }
            : { text: `$${tokenQuota.leftUsd.toFixed(2)}`, tone: "ok" };
    }
    if (tokenQuota?.state === "loading") return { text: "Checking...", tone: "muted" };
    if (tokenQuota?.state === "error") return { text: "Quota err", tone: "warn" };
    const trimmed = value.trim();
    if (trimmed) return { text: trimmed.length > 4 ? `••••${trimmed.slice(-4)}` : "••••", tone: "muted" };
    return { text: "Empty", tone: "muted" };
}

function TokenQuotaBar({ q }) {
    if (!q) return null;
    if (q.state === "loading") return <p className="token-foot-note">Checking quota...</p>;
    if (q.state === "error") return <p className="token-foot-note err">{q.text}</p>;

    const pct = q.limitUsd > 0 ? Math.min(100, Math.round((q.leftUsd / q.limitUsd) * 100)) : 0;
    const tone = q.leftUsd <= 0 || pct < 15 ? "warn" : "ok";
    const reset = shortResetText(q.resetsAt);

    return (
        <div className={`token-quota ${tone}`}>
            <div className="token-bar" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
            </div>
            <div className="token-foot">
                <span className="token-foot-val">
                    <b>{q.leftUsd <= 0 ? "No quota" : `$${q.leftUsd.toFixed(2)}`}</b>
                    <span> / ${q.limitUsd.toFixed(2)}</span>
                </span>
                {reset && (
                    <span className="token-foot-reset" title={resetText(q.resetsAt)}>
                        {reset}
                    </span>
                )}
            </div>
        </div>
    );
}

/** One compact token row. Collapsed by default; clicking the header expands input and quota details. */
function TokenItem({
    id,
    index,
    name,
    providerLabel,
    placeholder,
    value,
    result,
    tokenQuota,
    shown,
    expanded,
    movable,
    canRemove,
    onToggleExpand,
    onToggleShown,
    onChange,
    onRemove,
}) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
    const title = name || `Token ${index + 1}`;
    const summary = tokenSummary(value, tokenQuota);

    return (
        <li
            ref={setNodeRef}
            className={`token-item${expanded ? " is-open" : ""}${isDragging ? " is-dragging" : ""}`}
            style={{ transform: CSS.Translate.toString(transform), transition }}
        >
            <div className="token-head">
                {movable && (
                    <button
                        type="button"
                        ref={setActivatorNodeRef}
                        className="token-grip"
                        aria-label={`Drag to reorder ${title}`}
                        title="Drag to set priority"
                        {...attributes}
                        {...listeners}
                    >
                        <Icon name="grip" />
                    </button>
                )}
                <button
                    type="button"
                    className="token-fold"
                    aria-expanded={expanded}
                    aria-label={`${expanded ? "Collapse" : "Expand"} ${title}`}
                    onClick={onToggleExpand}
                >
                    <Icon name="chevron" className={`token-chevron${expanded ? " up" : ""}`} />
                    <span className="token-name">{title}</span>
                    {index === 0 && <span className="token-badge">Primary</span>}
                    <span className="token-meta">
                        {result && (
                            <span
                                className={`token-check ${result.ok ? "ok" : "err"}`}
                                title={result.text}
                                aria-label={result.text}
                            >
                                <Icon name={result.ok ? "check" : "info"} />
                            </span>
                        )}
                        {summary && <span className={`token-summary ${summary.tone}`}>{summary.text}</span>}
                    </span>
                </button>
                <button
                    type="button"
                    className="token-remove"
                    aria-label={`Remove ${title}`}
                    title={`Remove ${title}`}
                    disabled={!canRemove}
                    onClick={onRemove}
                >
                    <Icon name="trash" />
                </button>
            </div>

            {expanded && (
                <div className="token-body">
                    <div className="token-row">
                        <span className="input-wrap">
                            <input
                                type={shown ? "text" : "password"}
                                value={value}
                                onChange={(e) => onChange(e.target.value)}
                                placeholder={placeholder}
                                aria-label={`${providerLabel} token ${index + 1}${index === 0 ? " (primary)" : ""}`}
                                autoComplete="off"
                                spellCheck={false}
                            />
                            <button
                                type="button"
                                className="icon-btn"
                                aria-label={shown ? "Hide token" : "Show token"}
                                onClick={onToggleShown}
                            >
                                <Icon name={shown ? "eyeOff" : "eye"} />
                            </button>
                        </span>
                    </div>

                    {result && (
                        <p className={`token-status ${result.ok ? "ok" : "err"}`} role="status">
                            <Icon name={result.ok ? "check" : "info"} />
                            <span>{result.text}</span>
                        </p>
                    )}

                    {value.trim() && <TokenQuotaBar q={tokenQuota} />}
                </div>
            )}
        </li>
    );
}

export default function ProviderSettings({ open = false }) {
    const selectedId = useProviderStore((s) => s.selectedId);
    const account = useProviderStore((s) => s.accounts[s.selectedId]);
    const results = useProviderStore((s) => s.results[s.selectedId]) || NO_RESULTS;
    const quota = useProviderStore((s) => s.quota[s.selectedId]) || NO_RESULTS;
    const names = useProviderStore((s) => s.names[s.selectedId]) || NO_RESULTS;
    const testing = useProviderStore((s) => !!s.testing[s.selectedId]);
    const running = useSearchStore((s) => s.running);
    const { select, setName, setApiUrl, addToken, setToken, removeToken, moveToken, setRemember, setAutoSwitch, testConnection, refreshQuota } =
        useProviderStore.getState();

    const provider = getProvider(selectedId);
    const providerLabel = (provider.hasCustomEndpoint && account.name?.trim()) || provider.label;
    const hasQuota = Boolean(provider.getQuota);
    const [prevOpen, setPrevOpen] = useState(open);
    const [visible, setVisible] = useState({});
    const [openTokens, setOpenTokens] = useState({});

    if (open !== prevOpen) {
        setPrevOpen(open);
        if (open) {
            setOpenTokens({});
            setVisible({});
        }
    }

    const filled = account.tokens.filter((t) => t.value.trim());
    const tested = filled.filter((t) => results[t.id]);
    const working = tested.filter((t) => results[t.id].ok).length;
    const checking = filled.some((t) => quota[t.id]?.state === "loading");
    const multiple = account.tokens.length > 1;

    useEffect(() => {
        if (hasQuota && filled.some((t) => !quota[t.id])) {
            refreshQuota(selectedId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId, hasQuota]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const handleDragEnd = ({ active, over }) => {
        if (over && active.id !== over.id) moveToken(selectedId, active.id, over.id);
    };

    const isExpanded = (t) => (t.id in openTokens ? openTokens[t.id] : filled.length === 0 && !t.value.trim());

    const handleAddToken = () => {
        const created = addToken(selectedId);
        if (created?.id) setOpenTokens((o) => ({ ...o, [created.id]: true }));
    };

    const handleTokenChange = (tokenId, value) => {
        if (!(tokenId in openTokens)) setOpenTokens((o) => ({ ...o, [tokenId]: true }));
        setToken(selectedId, tokenId, value);
    };

    const handleTestConnection = async () => {
        await testConnection(selectedId);
        const latestResults = useProviderStore.getState().results[selectedId] || NO_RESULTS;
        const failedIds = filled.filter((t) => latestResults[t.id] && !latestResults[t.id].ok).map((t) => [t.id, true]);
        if (failedIds.length) {
            setOpenTokens((o) => ({ ...o, ...Object.fromEntries(failedIds) }));
        }
    };

    return (
        <Card
            icon="lock"
            tour="provider"
            title="Job data provider"
            subtitle={
                filled.length
                    ? `${providerLabel} · ${filled.length} token${filled.length > 1 ? "s" : ""}`
                    : `Connect your ${providerLabel} token`
            }
        >
            <div className="provider-select-row">
                <label htmlFor="provider-select">Provider</label>
                <span className="input-wrap provider-select-wrap">
                    <select id="provider-select" value={selectedId} onChange={(e) => select(e.target.value)} disabled={running}>
                        {PROVIDER_LIST.map((p) => (
                            <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                    </select>
                    <Icon name="chevron" className="trail" />
                </span>
            </div>

            {provider.hasCustomEndpoint && (
                <div className="provider-custom-fields">
                    <div className="provider-custom-field">
                        <label htmlFor="provider-name">Provider name</label>
                        <input
                            id="provider-name"
                            type="text"
                            value={account.name || ""}
                            onChange={(e) => setName(selectedId, e.target.value)}
                            placeholder="e.g. RoleRadar"
                            disabled={running}
                        />
                    </div>
                    <div className="provider-custom-field">
                        <label htmlFor="provider-api-url">API URL</label>
                        <input
                            id="provider-api-url"
                            type="url"
                            value={account.apiUrl || ""}
                            onChange={(e) => setApiUrl(selectedId, e.target.value)}
                            placeholder="http://localhost:8000"
                            disabled={running}
                            spellCheck={false}
                        />
                    </div>
                </div>
            )}

            <div className="provider-tokens">
                <div className="provider-tokens-head">
                    <span>{providerLabel} tokens</span>
                    <button type="button" className="btn soft sm" onClick={handleAddToken}>
                        <Icon name="plusCircle" />
                        Add token
                    </button>
                </div>

                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={account.tokens.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                        <ul className="token-list">
                            {account.tokens.map((t, i) => {
                                const expanded = isExpanded(t);
                                return (
                                    <TokenItem
                                        key={t.id}
                                        id={t.id}
                                        index={i}
                                        name={names[t.id]}
                                        providerLabel={providerLabel}
                                        placeholder={provider.tokenPlaceholder}
                                        value={t.value}
                                        result={results[t.id]}
                                        tokenQuota={quota[t.id]}
                                        shown={!!visible[t.id]}
                                        expanded={expanded}
                                        movable={multiple}
                                        canRemove={multiple || !!t.value}
                                        onToggleExpand={() => setOpenTokens((o) => ({ ...o, [t.id]: !expanded }))}
                                        onToggleShown={() => setVisible((v) => ({ ...v, [t.id]: !v[t.id] }))}
                                        onChange={(value) => handleTokenChange(t.id, value)}
                                        onRemove={() => removeToken(selectedId, t.id)}
                                    />
                                );
                            })}
                        </ul>
                    </SortableContext>
                </DndContext>
            </div>

            <div className="provider-prefs">
                <label className="provider-pref">
                    <span className="provider-pref-text">
                        <b>Auto-switch tokens</b>
                        <small>Use the next token when quota runs out</small>
                    </span>
                    <span className="provider-switch">
                        <input
                            type="checkbox"
                            role="switch"
                            checked={account.autoSwitch}
                            onChange={(e) => setAutoSwitch(selectedId, e.target.checked)}
                        />
                        <span className="provider-switch-track" aria-hidden="true" />
                    </span>
                </label>

                <label className="provider-pref" title="Stored unencrypted in this browser only">
                    <span className="provider-pref-text">
                        <b>Remember tokens</b>
                        <small>{account.remember ? "Saved in browser (unencrypted)" : "Keep tokens on this device"}</small>
                    </span>
                    <span className="provider-switch">
                        <input
                            type="checkbox"
                            role="switch"
                            checked={account.remember}
                            onChange={(e) => setRemember(selectedId, e.target.checked)}
                        />
                        <span className="provider-switch-track" aria-hidden="true" />
                    </span>
                </label>
            </div>

            <div className="provider-actions">
                <button
                    type="button"
                    className="btn soft sm"
                    disabled={testing || !filled.length || (provider.hasCustomEndpoint && !account.apiUrl?.trim())}
                    onClick={handleTestConnection}
                >
                    <Icon name={testing ? "bolt" : "check"} />
                    {testing ? "Testing..." : filled.length > 1 ? `Test all (${filled.length})` : "Test connection"}
                </button>
                {hasQuota && (
                    <button
                        type="button"
                        className="btn soft sm"
                        disabled={!filled.length || checking}
                        onClick={() => refreshQuota(selectedId)}
                    >
                        <Icon name="reset" />
                        {checking ? "Checking..." : "Refresh quota"}
                    </button>
                )}
            </div>

            {!testing && filled.length > 1 && tested.length === filled.length && (
                <p className={`provider-status ${working === filled.length ? "ok" : "err"}`} role="status">
                    <Icon name={working === filled.length ? "check" : "info"} />
                    <span>{working} of {filled.length} tokens working</span>
                </p>
            )}
        </Card>
    );
}
