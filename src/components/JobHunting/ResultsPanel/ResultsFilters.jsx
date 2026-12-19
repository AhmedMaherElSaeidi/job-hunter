import Icon from "../../Icon/Icon";
import { POSTED_WINDOWS, SCORE_BANDS } from "../../../constants/resultsConstants";

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function SelectField({ id, label, value, onChange, choices }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="input-wrap">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {choices.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
        <Icon name="chevron" className="trail" />
      </span>
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="rp-toggle">
      <span className="rp-toggle-text">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function PickGroup({ label, options, selected, onChange }) {
  if (!options.length) return null;
  return (
    <div className="field">
      <span>{label}</span>
      <div className="picks" role="group" aria-label={label}>
        {options.map(({ value, label: text, count }) => (
          <button key={value} type="button" className="pick" aria-pressed={selected.includes(value)} onClick={() => onChange(toggle(selected, value))}>
            {text ?? value}<small className="rp-pick-count">{count}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The filters, shown inside the Filters modal. `view` is what useResultsView returns. */
export default function ResultsFilters({ view }) {
  const { filters, setFilter, options } = view;

  return (
    <div className="rp-menu">
      <div className="rp-menu-grid">
        {options.scored && (
          <SelectField id="rp-score" label="Match with your CV" value={String(filters.minScore)} onChange={(v) => setFilter("minScore", Number(v))} choices={SCORE_BANDS} />
        )}
        <SelectField id="rp-posted" label="Posted" value={filters.posted} onChange={(v) => setFilter("posted", v)} choices={POSTED_WINDOWS} />
      </div>

      <div className="field">
        <span><Icon name="plane" className="inline-icon" />Visa &amp; relocation</span>
        <div className="rp-toggles">
          {(options.hasVisa || filters.visaOnly) && (
            <ToggleRow
              label="Visa sponsorship or relocation only"
              hint="Only jobs that offer sponsorship or relocation help"
              checked={filters.visaOnly}
              onChange={(v) => setFilter("visaOnly", v)}
            />
          )}
          <ToggleRow
            label="Hide jobs that refuse sponsorship"
            hint="Removes postings that say no sponsorship or nationals only"
            checked={filters.hideBlocked}
            onChange={(v) => setFilter("hideBlocked", v)}
          />
        </div>
      </div>

      <PickGroup label="Country" options={options.countries} selected={filters.countries} onChange={(v) => setFilter("countries", v)} />
      <PickGroup label="Experience required" options={options.experience} selected={filters.experience} onChange={(v) => setFilter("experience", v)} />
      <PickGroup label="Seniority" options={options.seniority} selected={filters.seniority} onChange={(v) => setFilter("seniority", v)} />
      <PickGroup label="Employment type" options={options.employmentTypes} selected={filters.employmentTypes} onChange={(v) => setFilter("employmentTypes", v)} />
      <PickGroup label="Skills from your CV" options={options.skills} selected={filters.skills} onChange={(v) => setFilter("skills", v)} />

      {filters.skills.length > 1 && (
        <div className="seg soft rp-skill-mode" role="radiogroup" aria-label="Skill match mode">
          {[[false, "Any of these skills"], [true, "All of these skills"]].map(([value, label]) => (
            <button key={label} type="button" role="radio" aria-checked={filters.allSkills === value} className={filters.allSkills === value ? "on" : ""} onClick={() => setFilter("allSkills", value)}>
              {label}
            </button>
          ))}
        </div>
      )}

      <p className="note">Jobs with a posting date that cannot be read stay visible when you filter by date.</p>
    </div>
  );
}
