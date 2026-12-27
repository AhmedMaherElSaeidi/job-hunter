import { useEffect, useMemo, useRef, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { PRESET_POSITIONS } from "../../../constants/searchConstants";
import { useCvStore } from "../../../hooks/useCvStore";
import { useJobsStore } from "../../../hooks/useJobsStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { cvPositions } from "../../../utils/cvPositions";
import "./TitlesCard.scss";

const has = (list, value) => list.some((x) => x.toLowerCase() === value.toLowerCase());

export default function TitlesCard({ embedded = false }) {
    const cv = useCvStore((s) => s.cv);
    const customTitles = useSearchStore((s) => s.customTitles);
    const cvOff = useSearchStore((s) => s.cvOff);
    const historyTitles = useJobsStore((s) => s.titles);
    const { addTitle, removeTitle, toggleCvTitle } = useSearchStore.getState();

    const [draft, setDraft] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [activeOpt, setActiveOpt] = useState(0);
    const lookupRef = useRef(null);
    const optionEls = useRef({});

    const fromCv = useMemo(() => cvPositions(cv), [cv]);
    const activeCv = useMemo(() => fromCv.filter((t) => !has(cvOff, t)), [fromCv, cvOff]);
    const pausedCv = useMemo(() => fromCv.filter((t) => has(cvOff, t)), [fromCv, cvOff]);
    const activeCustom = useMemo(() => customTitles.filter((t) => !has(activeCv, t)), [customTitles, activeCv]);

    const selected = useMemo(
        () => [
            ...activeCv.map((title) => ({ title, source: "cv" })),
            ...activeCustom.map((title) => ({ title, source: "custom" })),
        ],
        [activeCv, activeCustom],
    );

    const selectedNames = useMemo(() => selected.map((s) => s.title), [selected]);

    // Merge preset, CV, and previously searched titles into one deduplicated suggestion pool.
    const suggestionPool = useMemo(() => {
        const seen = new Set();
        const out = [];
        for (const t of [...fromCv, ...PRESET_POSITIONS, ...historyTitles]) {
            const clean = String(t || "").trim();
            if (!clean) continue;
            const key = clean.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            out.push(clean);
        }
        return out;
    }, [fromCv, historyTitles]);

    const trimmedDraft = draft.trim();
    const isDuplicate = Boolean(trimmedDraft && has(selectedNames, trimmedDraft));

    // Only suggest unselected titles while typing.
    const matches = useMemo(() => {
        const q = trimmedDraft.toLowerCase();
        if (!q) return [];
        const starts = [];
        const contains = [];
        for (const t of suggestionPool) {
            if (has(selectedNames, t)) continue;
            const low = t.toLowerCase();
            if (low.startsWith(q)) starts.push(t);
            else if (low.includes(q)) contains.push(t);
        }
        return [...starts, ...contains].slice(0, 8);
    }, [trimmedDraft, suggestionPool, selectedNames]);

    // Inline ghost completion for the top prefix match (when user hasn't added a trailing space that breaks prefix).
    const inlineCompletion = useMemo(() => {
        if (!draft || isDuplicate) return "";
        const low = draft.toLowerCase();
        const hit = matches.find((t) => t.toLowerCase().startsWith(low));
        return hit ? hit.slice(draft.length) : "";
    }, [draft, isDuplicate, matches]);

    const showMenu = menuOpen && trimmedDraft.length > 0 && matches.length > 0 && !isDuplicate;
    const safeIndex = Math.min(activeOpt, Math.max(0, matches.length - 1));

    useEffect(() => {
        if (!showMenu) return undefined;
        const onPointerDown = (e) => {
            if (lookupRef.current && !lookupRef.current.contains(e.target)) setMenuOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [showMenu]);

    useEffect(() => {
        if (showMenu && matches[safeIndex]) {
            optionEls.current[matches[safeIndex]]?.scrollIntoView({ block: "nearest" });
        }
    }, [showMenu, safeIndex, matches]);

    const commitTitle = (rawTitle) => {
        const clean = String(rawTitle || "").trim();
        if (!clean || has(selectedNames, clean)) return;
        const pausedMatch = pausedCv.find((t) => t.toLowerCase() === clean.toLowerCase());
        if (pausedMatch) toggleCvTitle(pausedMatch);
        else addTitle(clean);
        setDraft("");
        setMenuOpen(false);
        setActiveOpt(0);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Tab" && inlineCompletion) {
            e.preventDefault();
            setDraft(draft + inlineCompletion);
            setActiveOpt(0);
        } else if (e.key === "ArrowDown" && showMenu) {
            e.preventDefault();
            setActiveOpt((i) => (i + 1) % matches.length);
        } else if (e.key === "ArrowUp" && showMenu) {
            e.preventDefault();
            setActiveOpt((i) => (i - 1 + matches.length) % matches.length);
        } else if (e.key === "Enter") {
            e.preventDefault();
            const pick = showMenu ? matches[safeIndex] : trimmedDraft;
            commitTitle(pick);
        } else if (e.key === "Escape") {
            setMenuOpen(false);
        }
    };

    const restoreCv = () => {
        for (const t of pausedCv) toggleCvTitle(t);
    };

    const content = (
        <>
            <div className="field">
                <label htmlFor="tt-add">Job title</label>
                <div className="tt-lookup" ref={lookupRef}>
                    <div className={`tt-add${isDuplicate ? " is-dup" : ""}`}>
                        <Icon name="briefcase" className="tt-add-icon" />
                        <div className="tt-input-stack">
                            {inlineCompletion && (
                                <span className="tt-ghost" aria-hidden="true">
                                    <span className="tt-ghost-typed">{draft}</span>
                                    <span className="tt-ghost-rest">{inlineCompletion}</span>
                                </span>
                            )}
                            <input
                                id="tt-add"
                                type="text"
                                role="combobox"
                                aria-expanded={showMenu}
                                aria-controls="tt-title-listbox"
                                aria-autocomplete="both"
                                value={draft}
                                onFocus={() => trimmedDraft && setMenuOpen(true)}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    setDraft(next);
                                    setMenuOpen(Boolean(next.trim()));
                                    setActiveOpt(0);
                                }}
                                onKeyDown={handleKeyDown}
                                placeholder="e.g. Solutions Engineer"
                                autoComplete="off"
                            />
                        </div>
                        <button
                            type="button"
                            className="btn primary sm tt-add-btn"
                            disabled={!trimmedDraft || isDuplicate}
                            onClick={() => commitTitle(trimmedDraft)}
                        >
                            <Icon name="plusCircle" />Add
                        </button>
                    </div>
                    {isDuplicate && <p className="tt-dup-note">“{trimmedDraft}” is already selected.</p>}

                    {showMenu && (
                        <ul id="tt-title-listbox" role="listbox" className="tt-dropdown">
                            {matches.map((title, idx) => {
                                const hi = idx === safeIndex;
                                return (
                                    <li key={title} role="option" aria-selected={hi}>
                                        <button
                                            type="button"
                                            ref={(el) => { optionEls.current[title] = el; }}
                                            className={`tt-opt${hi ? " hi" : ""}`}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => commitTitle(title)}
                                        >
                                            <span className="tt-opt-name">{title}</span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            <div className="tt-panel">
                <div className="tt-panel-head">
                    <span>Selected titles</span>
                    <div className="tt-panel-meta">
                        {pausedCv.length > 0 && (
                            <button type="button" className="tt-restore" onClick={restoreCv}>
                                Restore CV ({pausedCv.length})
                            </button>
                        )}
                        <span className="tt-count">{selected.length}</span>
                    </div>
                </div>

                {selected.length > 0 ? (
                    <ul className="chips tt-chips">
                        {selected.map(({ title, source }) => (
                            <li key={title}>
                                <span
                                    className={`tt-chip on ${source}`}
                                    title={source === "cv" ? "Auto-selected from your CV" : "Added manually"}
                                >
                                    <span className="tt-dot" aria-hidden="true" />
                                    <span className="tt-label">{title}</span>
                                    <button
                                        type="button"
                                        className="tt-x"
                                        aria-label={`Remove ${title}`}
                                        title={`Remove ${title}`}
                                        onClick={() => (source === "cv" ? toggleCvTitle(title) : removeTitle(title))}
                                    >
                                        <Icon name="x" />
                                    </button>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="note tt-empty">
                        {cv
                            ? "All CV titles are hidden. Restore them above or add a title to search."
                            : "Upload a CV to auto-select matching titles, or add a title above."}
                    </p>
                )}

                {pausedCv.length > 0 && selected.length > 0 && (
                    <div className="tt-paused">
                        <span className="tt-paused-label">From CV (excluded):</span>
                        <ul className="chips tt-chips">
                            {pausedCv.map((t) => (
                                <li key={t}>
                                    <button type="button" className="tt-chip muted" onClick={() => toggleCvTitle(t)} title={`Include ${t}`}>
                                        + {t}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </>
    );

    if (embedded) {
        return <section className="sc-section" data-tour="titles">{content}</section>;
    }

    return (
        <Card
            icon="briefcase"
            tour="titles"
            title="Job titles"
            collapsible
            subtitle={selected.length ? `${selected.length} title${selected.length === 1 ? "" : "s"} selected` : "Add titles to look for"}
        >
            {content}
        </Card>
    );
}
