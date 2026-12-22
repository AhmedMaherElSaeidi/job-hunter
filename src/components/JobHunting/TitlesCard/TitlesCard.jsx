import { useMemo, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { PRESET_POSITIONS } from "../../../constants/searchConstants";
import { useCvStore } from "../../../hooks/useCvStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { cvPositions, effectiveTitles } from "../../../utils/cvPositions";
import "./TitlesCard.scss";

const has = (list, value) => list.some((x) => x.toLowerCase() === value.toLowerCase());

export default function TitlesCard() {
    const cv = useCvStore((s) => s.cv);
    const customTitles = useSearchStore((s) => s.customTitles);
    const cvOff = useSearchStore((s) => s.cvOff);
    const { addTitle, removeTitle, toggleCvTitle } = useSearchStore.getState();
    const [draft, setDraft] = useState("");

    const fromCv = useMemo(() => cvPositions(cv), [cv]);
    const active = useMemo(() => effectiveTitles({ customTitles, cvOff }, cv).length, [customTitles, cvOff, cv]);
    const presets = PRESET_POSITIONS.filter((p) => !has(customTitles, p) && !(has(fromCv, p) && !has(cvOff, p)));

    const add = () => {
        addTitle(draft);
        setDraft("");
    };

    return (
        <Card icon="briefcase" tour="titles" title="Job titles" collapsible subtitle={`${active} selected · suggested from your CV, plus your own`}>
            <div className="field">
                <div className="field">
                    <label htmlFor="tt-add">Add your own title</label>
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

                <span>From your CV</span>
                {fromCv.length ? (
                    <ul className="chips tt-chips">
                        {fromCv.map((t) => {
                            const on = !has(cvOff, t);
                            return (
                                <li key={t}>
                                    <button type="button" className={on ? "tt-chip on" : "tt-chip"} aria-pressed={on} onClick={() => toggleCvTitle(t)}>
                                        {on && <Icon name="check" />}{t}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="note">{cv ? "No titles found in your CV. Add your own below." : "Upload a CV in the CV tab to get title suggestions."}</p>
                )}
            </div>

            {customTitles.length > 0 && (
                <div className="field">
                    <span>Your titles</span>
                    <ul className="chips tt-chips">
                        {customTitles.map((t) => (
                            <li key={t}>
                                <span className="tt-chip on own">
                                    {t}
                                    <button type="button" className="tt-x" aria-label={`Remove ${t}`} onClick={() => removeTitle(t)}><Icon name="x" /></button>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}


            {presets.length > 0 && (
                <div className="field">
                    <span>Quick add</span>
                    <ul className="chips tt-chips">
                        {presets.map((t) => (
                            <li key={t}>
                                <button type="button" className="tt-chip" onClick={() => addTitle(t)}>+ {t}</button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Card>
    );
}