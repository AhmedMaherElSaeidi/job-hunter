import { useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { ALL_COUNTRIES, REGIONS, WORK_MODE_OPTIONS } from "../../../constants/searchConstants";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { countryCount, regionCountries, resolveTargets } from "../../../utils/searchPlan";
import "./LocationCard.scss";

export default function LocationCard() {
    const search = useSearchStore();
    const { toggleRegion, toggleRegionCountry, setRegionCountries, addCountry, removeCountry, setMode, setVisa } = useSearchStore.getState();
    const [open, setOpen] = useState({}); // { [regionId]: true } while a region's country list is expanded
    const [pick, setPick] = useState("");

    const total = countryCount(resolveTargets(search));
    const selected = REGIONS.filter((r) => search.regions.includes(r.id));

    return (
        <Card icon="globe" title="Where to search" subtitle={total ? `${total} countr${total === 1 ? "y" : "ies"} selected` : "Pick a continent or a country"}>
            <div className="field">
                <span>Work type</span>
                <div className="seg soft lc-seg" role="radiogroup" aria-label="Work type">
                    {WORK_MODE_OPTIONS.map((o) => (
                        <button key={o.value} type="button" role="radio" aria-checked={search.mode === o.value} className={search.mode === o.value ? "on" : ""} onClick={() => setMode(o.value)}>
                            {o.label}
                        </button>
                    ))}
                </div>
            </div>

            <label className="check">
                <input type="checkbox" checked={search.visa} onChange={(e) => setVisa(e.target.checked)} />
                <span>I need visa sponsorship or relocation support</span>
            </label>
            {search.visa && <p className="note info"><Icon name="info" />Only postings that mention visa sponsorship or relocation are searched, and each one is tagged.</p>}

            <div className="field">
                <span>Continents / regions</span>
                <ul className="chips lc-regions">
                    {REGIONS.map((r) => {
                        const on = search.regions.includes(r.id);
                        return (
                            <li key={r.id}>
                                <button type="button" className={on ? "lc-region on" : "lc-region"} aria-pressed={on} onClick={() => toggleRegion(r.id)}>
                                    {on && <Icon name="check" />}{r.label}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>

            {selected.map((r) => {
                const { available, active } = regionCountries(r, search);
                const expanded = !!open[r.id];
                return (
                    <section key={r.id} className="lc-block">
                        <header>
                            <button type="button" className="lc-toggle" aria-expanded={expanded} onClick={() => setOpen({ ...open, [r.id]: !expanded })}>
                                <Icon name="chevron" className={expanded ? "up" : ""} />
                                <b>{r.label}</b>
                                <span>{active.length} of {available.length} countries</span>
                            </button>
                            <div className="lc-bulk">
                                <button type="button" className="link" onClick={() => setRegionCountries(r.id, undefined)}>All</button>
                                <button type="button" className="link" onClick={() => setRegionCountries(r.id, [])}>None</button>
                            </div>
                        </header>
                        {expanded && (
                            <ul className="lc-countries">
                                {available.map((c) => (
                                    <li key={c}>
                                        <label className={active.includes(c) ? "lc-country on" : "lc-country"}>
                                            <input type="checkbox" checked={active.includes(c)} onChange={() => toggleRegionCountry(r.id, c)} />
                                            <span>{c}</span>
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                );
            })}

            <div className="field">
                <label htmlFor="lc-country">Or add a single country</label>
                <div className="lc-add">
                    <span className="input-wrap">
                        <select id="lc-country" value={pick} onChange={(e) => { if (e.target.value) { addCountry(e.target.value); } setPick(""); }}>
                            <option value="">Choose a country</option>
                            {ALL_COUNTRIES.filter((c) => !search.extraCountries.includes(c)).map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <Icon name="chevron" className="trail" />
                    </span>
                </div>
                {search.extraCountries.length > 0 && (
                    <ul className="chips lc-extra">
                        {search.extraCountries.map((c) => (
                            <li key={c}>
                                <span className="lc-region on own">
                                    <Icon name="pin" />{c}
                                    <button type="button" className="lc-x" aria-label={`Remove ${c}`} onClick={() => removeCountry(c)}><Icon name="x" /></button>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Card>
    );
}