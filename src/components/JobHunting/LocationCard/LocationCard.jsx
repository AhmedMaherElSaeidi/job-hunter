import { useEffect, useMemo, useRef, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { COUNTRY_OPTIONS, REGIONS, WORK_MODE_OPTIONS } from "../../../constants/searchConstants";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { countryCount, regionCountries, resolveTargets } from "../../../utils/searchPlan";
import "./LocationCard.scss";

export default function LocationCard({ embedded = false }) {
    const search = useSearchStore();
    const { toggleRegion, toggleRegionCountry, setRegionCountries, selectCountry, setMode } = useSearchStore.getState();
    const [open, setOpen] = useState({}); // { [regionId]: true } while a region's country list is expanded
    const [query, setQuery] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [activeOpt, setActiveOpt] = useState(0);
    const lookupRef = useRef(null);
    const optionEls = useRef({});

    const total = countryCount(resolveTargets(search));
    const selected = REGIONS.filter((r) => search.regions.includes(r.id) && regionCountries(r, search).active.length > 0);

    const matches = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return COUNTRY_OPTIONS;
        const starts = [];
        const contains = [];
        const byRegion = [];
        for (const opt of COUNTRY_OPTIONS) {
            const c = opt.country.toLowerCase();
            if (c.startsWith(q)) starts.push(opt);
            else if (c.includes(q)) contains.push(opt);
            else if (opt.regionLabel.toLowerCase().includes(q)) byRegion.push(opt);
        }
        return [...starts, ...contains, ...byRegion];
    }, [query]);

    const safeIndex = Math.min(activeOpt, Math.max(0, matches.length - 1));

    useEffect(() => {
        if (!menuOpen) return;
        const onPointerDown = (e) => {
            if (lookupRef.current && !lookupRef.current.contains(e.target)) setMenuOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [menuOpen]);

    useEffect(() => {
        if (menuOpen && matches[safeIndex]) {
            optionEls.current[matches[safeIndex].country]?.scrollIntoView({ block: "nearest" });
        }
    }, [menuOpen, safeIndex, matches]);

    const isCountryActive = (regionId, country) => {
        if (!search.regions.includes(regionId)) return false;
        const configured = search.regionCountries?.[regionId];
        return configured === undefined || configured.includes(country);
    };

    const pickCountry = (opt) => {
        selectCountry(opt.country);
        setQuery("");
        setMenuOpen(false);
        setActiveOpt(0);
    };

    const handleKeyDown = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setMenuOpen(true);
            setActiveOpt((i) => (matches.length ? (i + 1) % matches.length : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setMenuOpen(true);
            setActiveOpt((i) => (matches.length ? (i - 1 + matches.length) % matches.length : 0));
        } else if (e.key === "Enter" && menuOpen && matches[safeIndex]) {
            e.preventDefault();
            pickCountry(matches[safeIndex]);
        } else if (e.key === "Escape") {
            setMenuOpen(false);
        }
    };

    const content = (
        <>
            <div className="field">
                <label htmlFor="lc-country-search">Find a country</label>
                <div className="lc-lookup" ref={lookupRef}>
                    <div className="lc-lookup-box">
                        <Icon name="search" className="lc-lookup-icon" />
                        <input
                            id="lc-country-search"
                            type="text"
                            role="combobox"
                            aria-expanded={menuOpen}
                            aria-controls="lc-country-listbox"
                            aria-autocomplete="list"
                            value={query}
                            onFocus={() => setMenuOpen(true)}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setMenuOpen(true);
                                setActiveOpt(0);
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder="Search countries, e.g. Germany, Egypt, Canada"
                            autoComplete="off"
                        />
                        {query && (
                            <button
                                type="button"
                                className="lc-clear"
                                aria-label="Clear country search"
                                onClick={() => {
                                    setQuery("");
                                    setActiveOpt(0);
                                    setMenuOpen(true);
                                }}
                            >
                                <Icon name="x" />
                            </button>
                        )}
                    </div>
                    {menuOpen && (
                        <ul id="lc-country-listbox" role="listbox" className="lc-dropdown">
                            {matches.length > 0 ? (
                                matches.map((opt, idx) => {
                                    const active = isCountryActive(opt.regionId, opt.country);
                                    const hi = idx === safeIndex;
                                    return (
                                        <li key={`${opt.regionId}:${opt.country}`} role="option" aria-selected={active}>
                                            <button
                                                type="button"
                                                ref={(el) => { optionEls.current[opt.country] = el; }}
                                                className={`lc-opt${active ? " on" : ""}${hi ? " hi" : ""}`}
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => pickCountry(opt)}
                                            >
                                                <span className="lc-opt-name">
                                                    {active && <Icon name="check" />}
                                                    <span>{opt.country}</span>
                                                </span>
                                                <span className="lc-opt-region">{opt.regionLabel}</span>
                                            </button>
                                        </li>
                                    );
                                })
                            ) : (
                                <li className="lc-opt-empty">No matching countries found.</li>
                            )}
                        </ul>
                    )}
                </div>
            </div>

            <div className="field">
                <span>Work type</span>
                <div className="seg soft sm lc-seg" role="radiogroup" aria-label="Work type">
                    {WORK_MODE_OPTIONS.map((o) => (
                        <button key={o.value} type="button" role="radio" aria-checked={search.mode === o.value} className={search.mode === o.value ? "on" : ""} onClick={() => setMode(o.value)}>
                            {o.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="field">
                <span>Continents / regions</span>
                <ul className="chips lc-regions">
                    {REGIONS.map((r) => {
                        const on = search.regions.includes(r.id) && regionCountries(r, search).active.length > 0;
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
                    <section key={r.id} className={`lc-block${expanded ? " is-open" : ""}`}>
                        <header>
                            <button type="button" className="lc-toggle" aria-expanded={expanded} onClick={() => setOpen({ ...open, [r.id]: !expanded })}>
                                <span className="lc-chev"><Icon name="chevron" className={expanded ? "up" : ""} /></span>
                                <b>{r.label}</b>
                                <span className="lc-count">{active.length}/{available.length}</span>
                            </button>
                            <div className="lc-bulk">
                                <button type="button" className="lc-bulk-btn" onClick={() => setRegionCountries(r.id, undefined)}>All</button>
                                <button type="button" className="lc-bulk-btn none" onClick={() => setRegionCountries(r.id, [])}>None</button>
                            </div>
                        </header>
                        {!expanded && active.length > 0 && active.length < available.length && (
                            <ul className="chips lc-picked">
                                {active.map((c) => (
                                    <li key={c}>
                                        <span className="lc-region on own">
                                            <Icon name="pin" />{c}
                                            <button type="button" className="lc-x" aria-label={`Remove ${c}`} onClick={() => toggleRegionCountry(r.id, c)}>
                                                <Icon name="x" />
                                            </button>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {expanded && (
                            <ul className="lc-countries">
                                {available.map((c) => {
                                    const on = active.includes(c);
                                    return (
                                        <li key={c}>
                                            <button type="button" className={on ? "lc-country on" : "lc-country"} aria-pressed={on} onClick={() => toggleRegionCountry(r.id, c)}>
                                                {on && <Icon name="check" />}
                                                <span>{c}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                );
            })}
        </>
    );

    if (embedded) {
        return <section className="sc-section" data-tour="location">{content}</section>;
    }

    return (
        <Card icon="globe" tour="location" title="Where to search" collapsible subtitle={total ? `${total} countr${total === 1 ? "y" : "ies"} selected` : "Pick a continent or a country"}>
            {content}
        </Card>
    );
}