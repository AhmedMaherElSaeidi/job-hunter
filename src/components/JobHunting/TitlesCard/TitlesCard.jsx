import { useMemo, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { useCvStore } from "../../../hooks/useCvStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { cvPositions } from "../../../utils/cvPositions";
import "./TitlesCard.scss";

const has = (list, value) => list.some((x) => x.toLowerCase() === value.toLowerCase());

export default function TitlesCard({ embedded = false }) {
    const cv = useCvStore((s) => s.cv);
    const customTitles = useSearchStore((s) => s.customTitles);
    const cvOff = useSearchStore((s) => s.cvOff);
    const { addTitle, removeTitle, toggleCvTitle } = useSearchStore.getState();
    const [draft, setDraft] = useState("");

    const fromCv = useMemo(() => cvPositions(cv), [cv]);
    const activeCv = useMemo(() => fromCv.filter((t) => !has(cvOff, t)), [fromCv, cvOff]);
    const pausedCv = useMemo(() => fromCv.filter((t) => has(cvOff, t)), [fromCv, cvOff]);
    const activeCustom = useMemo(() => customTitles.filter((t) => !has(activeCv, t)), [customTitles, activeCv]);

    const selected = [
        ...activeCv.map((title) => ({ title, source: "cv" })),
        ...activeCustom.map((title) => ({ title, source: "custom" })),
    ];

    const add = () => {
        if (!draft.trim()) return;
        addTitle(draft);
        setDraft("");
    };

    const restoreCv = () => {
        for (const t of pausedCv) toggleCvTitle(t);
    };

    const content = (
        <>
            <div className="field">
                <label htmlFor="tt-add">Job title</label>
                <div className="tt-add">
                    <Icon name="briefcase" className="tt-add-icon" />
                    <input
                        id="tt-add"
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
                        placeholder="e.g. Solutions Engineer"
                        autoComplete="off"
                    />
                    <button type="button" className="btn primary sm tt-add-btn" disabled={!draft.trim()} onClick={add}>
                        <Icon name="plusCircle" />Add
                    </button>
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