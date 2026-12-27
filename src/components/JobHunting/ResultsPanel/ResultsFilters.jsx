import Icon from "../../Icon/Icon";
import { POSTED_WINDOWS, SCORE_BANDS } from "../../../constants/resultsConstants";

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function SegmentField({ icon, label, hint, choices, value, onChange }) {
  return (
    <section className="rp-filter-group">
      <header className="rp-fg-head">
        <span className="rp-fg-title">
          {icon && <Icon name={icon} />}
          <span>{label}</span>
        </span>
        {hint && <span className="rp-fg-hint">{hint}</span>}
      </header>
      <div className="seg soft sm rp-seg-row" role="radiogroup" aria-label={label}>
        {choices.map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={String(value) === String(v)}
            className={String(value) === String(v) ? "on" : ""}
            onClick={() => onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </section>
  );
}

function PickGroup({ icon, label, options, selected, onChange }) {
  if (!options.length) return null;
  return (
    <section className="rp-filter-group">
      <header className="rp-fg-head">
        <span className="rp-fg-title">
          {icon && <Icon name={icon} />}
          <span>{label}</span>
        </span>
        {selected.length > 0 && (
          <button type="button" className="rp-fg-clear" onClick={() => onChange([])}>
            Clear ({selected.length})
          </button>
        )}
      </header>
      <div className="picks rp-picks" role="group" aria-label={label}>
        {options.map(({ value, label: text, count }) => (
          <button
            key={value}
            type="button"
            className="pick rp-pick"
            aria-pressed={selected.includes(value)}
            onClick={() => onChange(toggle(selected, value))}
          >
            <span>{text ?? value}</span>
            <small className="rp-pick-count">{count}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

/** The filters, shown inside the Filters modal. `view` is what useResultsView returns. */
export default function ResultsFilters({ view }) {
  const { filters, setFilter, options } = view;

  return (
    <div className="rp-menu">
      <div className="rp-menu-top">
        {options.scored && (
          <SegmentField
            icon="bolt"
            label="Match with your CV"
            choices={SCORE_BANDS}
            value={filters.minScore}
            onChange={(v) => setFilter("minScore", Number(v))}
          />
        )}
        <SegmentField
          icon="calendar"
          label="Posted date"
          hint="Unreadable dates stay visible"
          choices={POSTED_WINDOWS}
          value={filters.posted}
          onChange={(v) => setFilter("posted", v)}
        />
      </div>

      <PickGroup icon="pin" label="Country" options={options.countries} selected={filters.countries} onChange={(v) => setFilter("countries", v)} />
      <PickGroup icon="briefcase" label="Experience required" options={options.experience} selected={filters.experience} onChange={(v) => setFilter("experience", v)} />
      <PickGroup icon="layers" label="Seniority" options={options.seniority} selected={filters.seniority} onChange={(v) => setFilter("seniority", v)} />
      <PickGroup icon="tag" label="Employment type" options={options.employmentTypes} selected={filters.employmentTypes} onChange={(v) => setFilter("employmentTypes", v)} />
    </div>
  );
}
