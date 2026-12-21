import { useState } from "react";
import Icon from "../../../Icon/Icon";
import SectionCard from "../../shared/SectionCard/SectionCard";
import DateModeFields from "../../shared/DateModeFields/DateModeFields";
import { formatEducationDate, parseEducationDate } from "../../../../utils/cvSections";
import { EDUCATION_CONFIG as CFG, EMPTY_EDU } from "./educationConfig";
import "./EducationCard.scss";

export default function EducationCard({ entries, hl, onSave, onRemove, handle, config = CFG }) {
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
    <SectionCard handle={handle} icon={config.icon} title={config.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((e, idx) => (
            <div key={idx} className="cv-edit-entry">
              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>{config.degreeLabel}</span>
                  <input type="text" value={e.degree} onChange={(ev) => update(idx, { degree: ev.target.value })} placeholder={config.degreePlaceholder} />
                </label>
                <label className="cv-edit-field">
                  <span>{config.institutionLabel}</span>
                  <input type="text" value={e.institution} onChange={(ev) => update(idx, { institution: ev.target.value })} placeholder={config.institutionPlaceholder} />
                </label>
                <label className="cv-edit-field">
                  <span>{config.locationLabel}</span>
                  <input type="text" value={e.location} onChange={(ev) => update(idx, { location: ev.target.value })} placeholder={config.locationPlaceholder} />
                </label>
                <label className="cv-edit-field">
                  <span>{config.gpaLabel}</span>
                  <input type="text" value={e.gpa} onChange={(ev) => update(idx, { gpa: ev.target.value })} placeholder={config.gpaPlaceholder} />
                </label>
              </div>

              <DateModeFields
                value={e}
                yearLabel={config.yearLabel}
                monthLabel={config.monthLabel}
                onChange={(patch) => update(idx, patch)}
              />

              <label className="cv-edit-field">
                <span>{config.detailsLabel}</span>
                <textarea className="cv-textarea" rows={2} value={e.detailsText} onChange={(ev) => update(idx, { detailsText: ev.target.value })} />
              </label>
              <div className="cv-edit-foot">
                <button type="button" className="cv-act-btn" onClick={() => setDraft(draft.filter((_, i) => i !== idx))}>{config.removeLabel}</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, { ...EMPTY_EDU }])}>{config.addLabel}</button>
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
        <p className="cv-empty">{config.emptyText}</p>
      )}
    </SectionCard>
  );
}
