import { useState } from "react";
import Icon from "../../Icon/Icon";
import SectionCard from "../SectionCard/SectionCard";
import DateRangeFields from "../DateRangeFields/DateRangeFields";
import { EDU_DATE_MODE, EDU_DATE_MODE_OPTIONS } from "../../../constants/cvConstants";
import { formatEducationDate, parseEducationDate } from "../../../utils/cvSections";
import "./EducationCard.scss";

const EMPTY_EDU = {
  degree: "",
  institution: "",
  location: "",
  gpa: "",
  detailsText: "",
  dateMode: EDU_DATE_MODE.RANGE,
  from: "",
  to: "",
  present: false,
  gradYear: "",
  gradMonth: "",
};

export default function EducationCard({ entries, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const startEdit = () => {
    const list = entries.map((e) => {
      const parsed = parseEducationDate(e.date);
      return {
        ...e,
        ...parsed,
        dateMode: e.dateMode || parsed.dateMode,
        detailsText: (e.details || []).join("\n"),
      };
    });
    setDraft(list.length ? list : [{ ...EMPTY_EDU }]);
    setEditing(true);
  };

  const save = () => {
    const cleaned = draft
      .map((e) => ({
        degree: e.degree.trim(),
        institution: e.institution.trim(),
        location: e.location.trim(),
        date: formatEducationDate(e),
        dateMode: e.dateMode,
        gpa: e.gpa.trim(),
        details: e.detailsText.split("\n").map((l) => l.trim()).filter(Boolean),
      }))
      .filter((e) => e.degree || e.institution || e.details.length);
    onSave(cleaned);
    setEditing(false);
  };

  const update = (idx, patch) => setDraft(draft.map((e, i) => (i === idx ? { ...e, ...patch } : e)));

  return (
    <SectionCard handle={handle} icon="cap" title="Education" editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((e, idx) => (
            <div key={idx} className="cv-edit-entry">
              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>Degree</span>
                  <input type="text" value={e.degree} onChange={(ev) => update(idx, { degree: ev.target.value })} placeholder="e.g. B.Sc. Computer Science" />
                </label>
                <label className="cv-edit-field">
                  <span>University / Institution</span>
                  <input type="text" value={e.institution} onChange={(ev) => update(idx, { institution: ev.target.value })} placeholder="University name" />
                </label>
                <label className="cv-edit-field">
                  <span>Location</span>
                  <input type="text" value={e.location} onChange={(ev) => update(idx, { location: ev.target.value })} placeholder="City, Country" />
                </label>
                <label className="cv-edit-field">
                  <span>GPA (optional)</span>
                  <input type="text" value={e.gpa} onChange={(ev) => update(idx, { gpa: ev.target.value })} placeholder="e.g. 3.85/4.0" />
                </label>
              </div>

              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>Date format</span>
                  <select value={e.dateMode} onChange={(ev) => update(idx, { dateMode: ev.target.value })}>
                    {EDU_DATE_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
                {e.dateMode === EDU_DATE_MODE.YEAR && (
                  <label className="cv-edit-field">
                    <span>Graduation year</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1950"
                      max="2100"
                      step="1"
                      value={e.gradYear}
                      onChange={(ev) => update(idx, { gradYear: ev.target.value })}
                      placeholder="e.g. 2024"
                    />
                  </label>
                )}
                {e.dateMode === EDU_DATE_MODE.MONTH_YEAR && (
                  <label className="cv-edit-field">
                    <span>Graduation month &amp; year</span>
                    <input type="month" value={e.gradMonth} onChange={(ev) => update(idx, { gradMonth: ev.target.value })} />
                  </label>
                )}
              </div>
              {e.dateMode === EDU_DATE_MODE.RANGE && (
                <DateRangeFields from={e.from} to={e.to} present={e.present} onChange={(range) => update(idx, range)} />
              )}

              <label className="cv-edit-field">
                <span>Additional Details (optional, one per line)</span>
                <textarea className="cv-textarea" rows={2} value={e.detailsText} onChange={(ev) => update(idx, { detailsText: ev.target.value })} />
              </label>
              <div className="cv-edit-foot">
                <button type="button" className="cv-act-btn" onClick={() => setDraft(draft.filter((_, i) => i !== idx))}>Remove entry</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, { ...EMPTY_EDU }])}>+ Add education</button>
          </div>
        </div>
      ) : entries.length > 0 ? (
        <div className="cv-edu-list">
          {entries.map((e, i) => (
            <article key={i} className="cv-edu-item">
              <div className="cv-exp-head">
                <div className="cv-exp-primary">
                  <h4>{hl(e.degree)}</h4>
                  {(e.institution || e.location) && (
                    <div className="cv-exp-meta">
                      {e.institution && <span className="cv-company">{hl(e.institution)}</span>}
                      {e.institution && e.location && <span className="cv-sep" aria-hidden="true">·</span>}
                      {e.location && <span className="cv-loc"><Icon name="pin" />{e.location}</span>}
                    </div>
                  )}
                </div>
                {(e.date || e.gpa) && (
                  <div className="cv-edu-badges">
                    {e.date && <span className="cv-date-pill">{e.date}</span>}
                    {e.gpa && <span className="cv-gpa-pill">GPA: {e.gpa}</span>}
                  </div>
                )}
              </div>
              {e.details?.length > 0 && (
                <ul className="cv-bullets">
                  {e.details.map((d, k) => <li key={k}>{hl(d)}</li>)}
                </ul>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="cv-empty">No education added yet. Click Edit to add a degree.</p>
      )}
    </SectionCard>
  );
}
