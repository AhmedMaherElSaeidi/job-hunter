import Icon from "../../Icon/Icon";
import { POSTED_WINDOWS, SCORE_BANDS } from "../../../constants/resultsConstants";

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function ChoiceSection({ icon, label, hint, choices, value, onChange }) {
  return (
    <section className="rp-filter-sec">
      <header className="rp-fg-head">
        <span className="rp-fg-title">
          {icon && <Icon name={icon} />}
          <span>{label}</span>
        </span>
        {hint && <span className="rp-fg-hint">{hint}</span>}
      </header>
      <div className="rp-fg-options" role="radiogroup" aria-label={label}>
        {choices.map(([v, text]) => {
          const active = String(value) === String(v);
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={active}
              className={`rp-fopt${active ? " on" : ""}`}
              onClick={() => onChange(v)}
            >
              {text}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MultiSection({ icon, label, options, selected, onChange }) {
  if (!options.length) return null;
  return (
    <section className="rp-filter-sec">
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
      <div className="rp-fg-options" role="group" aria-label={label}>
        {options.map(({ value, label: text, count }) => {
          const active = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              className={`rp-fopt${active ? " on" : ""}`}
              aria-pressed={active}
              onClick={() => onChange(toggle(selected, value))}
            >
              <span>{text ?? value}</span>
              <span className="rp-fopt-count">{count}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The filters, shown inside the Filters modal. `view` is what useResultsView returns. */
export default function ResultsFilters({ view }) {
  const { filters, setFilter, options } = view;

  return (
    <div className="rp-menu">
      {options.scored && (
        <ChoiceSection
          icon="bolt"
          label="Match with your CV"
          choices={SCORE_BANDS}
          value={filters.minScore}
          onChange={(v) => setFilter("minScore", Number(v))}
        />
      )}
      <ChoiceSection
        icon="calendar"
        label="Posted date"
        hint="Unknown dates stay visible"
        choices={POSTED_WINDOWS}
        value={filters.posted}
        onChange={(v) => setFilter("posted", v)}
      />
      <MultiSection icon="pin" label="Country" options={options.countries} selected={filters.countries} onChange={(v) => setFilter("countries", v)} />
      <MultiSection icon="briefcase" label="Experience required" options={options.experience} selected={filters.experience} onChange={(v) => setFilter("experience", v)} />
      <MultiSection icon="layers" label="Seniority" options={options.seniority} selected={filters.seniority} onChange={(v) => setFilter("seniority", v)} />
      <MultiSection icon="tag" label="Employment type" options={options.employmentTypes} selected={filters.employmentTypes} onChange={(v) => setFilter("employmentTypes", v)} />
    </div>
  );
}
