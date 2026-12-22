import { useEffect, useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import Toggle from "../../Toggle/Toggle";
import QuotaMeter from "../QuotaMeter/QuotaMeter";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { PROVIDER_LIST, getProvider } from "../../../services/providers";
import "./ProviderSettings.scss";

const NO_RESULTS = {};

function tokenSummary(value, tokenQuota) {
    if (tokenQuota?.state === "ok") {
        return tokenQuota.leftUsd <= 0
            ? { text: "No quota", tone: "warn" }
            : { text: `$${tokenQuota.leftUsd.toFixed(2)} left`, tone: "ok" };
    }
    if (tokenQuota?.state === "loading") return { text: "Checking...", tone: "muted" };
    if (tokenQuota?.state === "error") return { text: "Error", tone: "warn" };
    const trimmed = value.trim();
    if (trimmed) return { text: trimmed.length > 4 ? `••••${trimmed.slice(-4)}` : "••••", tone: "muted" };
    return null;
}

/** One token card. Existing tokens are collapsed by default; clicking the header expands them. */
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
    const summary = !expanded ? tokenSummary(value, tokenQuota) : null;

    return (
        <li
            ref={setNodeRef}
            className={`token-item${expanded ? "" : " is-collapsed"}${isDragging ? " is-dragging" : ""}`}
            style={{ transform: CSS.Translate.toString(transform), transition }}
        >
            <div className="token-head">
                {movable && (
                    <button
                        type="button"
                        ref={setActivatorNodeRef}
                        className="token-grip"
                        aria-label={`Drag to reorder ${title}`}
                        title="Drag to reorder"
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
                    {summary && <span className={`token-summary ${summary.tone}`}>{summary.text}</span>}
                </button>
                <button type="button" className="token-remove" aria-label={`Remove ${title}`} title={`Remove ${title}`} disabled={!canRemove} onClick={onRemove}>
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
                            <button type="button" className="icon-btn" aria-label={shown ? "Hide token" : "Show token"} onClick={onToggleShown}>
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
                    {value.trim() && tokenQuota && (
                        <div className="token-quota">
                            <QuotaMeter q={tokenQuota} />
                        </div>
                    )}
                </div>
            )}
        </li>
    );
}

export default function ProviderSettings() {
    const selectedId = useProviderStore((s) => s.selectedId);
    const account = useProviderStore((s) => s.accounts[s.selectedId]);
    const results = useProviderStore((s) => s.results[s.selectedId]) || NO_RESULTS;
    const quota = useProviderStore((s) => s.quota[s.selectedId]) || NO_RESULTS;
    const names = useProviderStore((s) => s.names[s.selectedId]) || NO_RESULTS;
    const testing = useProviderStore((s) => !!s.testing[s.selectedId]);
    const running = useSearchStore((s) => s.running);
    const { select, addToken, setToken, removeToken, moveToken, setRemember, setAutoSwitch, testConnection, refreshQuota } =
        useProviderStore.getState();

    const provider = getProvider(selectedId);
    const [visible, setVisible] = useState({}); // { [tokenId]: true } while a token is shown in clear text
    const [openTokens, setOpenTokens] = useState({}); // { [tokenId]: boolean }; filled tokens default collapsed

    const filled = account.tokens.filter((t) => t.value.trim());
    const tested = filled.filter((t) => results[t.id]);
    const working = tested.filter((t) => results[t.id].ok).length;
    const checking = filled.some((t) => quota[t.id]?.state === "loading");
    const multiple = account.tokens.length > 1;

    useEffect(() => {
        if (filled.some((t) => !quota[t.id])) {
            refreshQuota(selectedId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId]);

    // Pointer or keyboard (space to lift, arrows to move). A small distance keeps a plain click from starting a drag.
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    const handleDragEnd = ({ active, over }) => {
        if (over && active.id !== over.id) moveToken(selectedId, active.id, over.id);
    };

    const isExpanded = (t) => (t.id in openTokens ? openTokens[t.id] : !t.value.trim());

    const handleTokenChange = (tokenId, value) => {
        if (!(tokenId in openTokens)) setOpenTokens((o) => ({ ...o, [tokenId]: true }));
        setToken(selectedId, tokenId, value);
    };

    const handleTestConnection = () => {
        setOpenTokens((o) => ({ ...o, ...Object.fromEntries(filled.map((t) => [t.id, true])) }));
        testConnection(selectedId);
    };

    return (
        <Card
            icon="lock"
            tour="provider"
            title="Job data provider"
            subtitle={
                filled.length
                    ? `${provider.label} · ${filled.length} token${filled.length > 1 ? "s" : ""}`
                    : `Connect your ${provider.label} token`
            }
        >
            <div className="field">
                <label htmlFor="provider-select">Provider</label>
                <span className="input-wrap">
                    <select id="provider-select" value={selectedId} onChange={(e) => select(e.target.value)} disabled={running}>
                        {PROVIDER_LIST.map((p) => (
                            <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                    </select>
                    <Icon name="chevron" className="trail" />
                </span>
            </div>

            <div className="field">
                <div className="provider-tokens-head">
                    <span>{provider.label} tokens</span>
                    <button type="button" className="btn soft sm" onClick={() => addToken(selectedId)}>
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
                                        providerLabel={provider.label}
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
                {multiple && <p className="note">Drag handles to change priority order.</p>}
            </div>

            <div className="toggles">
                <Toggle
                    label="Switch tokens automatically"
                    hint="Use the next token when one runs out of quota"
                    checked={account.autoSwitch}
                    onChange={(v) => setAutoSwitch(selectedId, v)}
                />
                <Toggle
                    label="Remember tokens"
                    hint="Keep them on this browser"
                    checked={account.remember}
                    onChange={(v) => setRemember(selectedId, v)}
                />
            </div>
            {account.remember && (
                <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>
            )}

            <div className="provider-actions">
                <button
                    type="button"
                    className="btn soft sm"
                    disabled={testing || !filled.length}
                    onClick={handleTestConnection}
                >
                    <Icon name={testing ? "bolt" : "check"} />
                    {testing ? "Testing..." : filled.length > 1 ? `Test all (${filled.length})` : "Test connection"}
                </button>
                <button
                    type="button"
                    className="btn soft sm"
                    disabled={!filled.length || checking}
                    onClick={() => refreshQuota(selectedId)}
                >
                    <Icon name="bolt" />
                    {checking ? "Checking..." : "Refresh quota"}
                </button>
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
