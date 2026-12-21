import { useState } from "react";
import Icon from "../../../Icon/Icon";
import SectionCard from "../../shared/SectionCard/SectionCard";
import DateModeFields from "../../shared/DateModeFields/DateModeFields";
import { calcDuration, formatEducationDate, parseEducationDate } from "../../../../utils/cvSections";
import { EMPTY_EXP, EXPERIENCE_CONFIG } from "./experienceConfig";
import "./ExperienceCard.scss";

/** One template for Work Experience and Internships: driven by its config. */
export default function ExperienceCard({
  entries,
  hl,
  onSave,
  onRemove,
  handle,
  config = EXPERIENCE_CONFIG,
  title,
  addLabel,
  emptyText,
}) {
  const cfg = {
    ...config,
    ...(title ? { title } : {}),
    ...(addLabel ? { addLabel } : {}),
    ...(emptyText ? { emptyText } : {}),
  };

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const startEdit = () => {
    const list = entries.map((e) => ({
      ...e,
      ...parseEducationDate(e.date),
      bulletsText: [...(e.notes || []), ...(e.bullets || [])].join("\n"),
    }));
    setDraft(list.length ? list : [{ ...EMPTY_EXP }]);
    setEditing(true);
  };

  const save = () => {
    const cleaned = draft
      .map((e) => {
        const date = formatEducationDate(e);
        return {
          jobTitle: e.jobTitle.trim(),
          company: e.company.trim(),
          location: e.location.trim(),
          date,
          duration: calcDuration(date),
          bullets: e.bulletsText.split("\n").map((l) => l.trim()).filter(Boolean),
          notes: [],
        };
      })
      .filter((e) => e.jobTitle || e.company || e.bullets.length);
    onSave(cleaned);
    setEditing(false);
  };

  const update = (idx, patch) => setDraft(draft.map((e, i) => (i === idx ? { ...e, ...patch } : e)));

  return (
    <SectionCard handle={handle} icon={cfg.icon} title={cfg.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {draft.map((e, idx) => (
            <div key={idx} className="cv-edit-entry">
              <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                  <span>{cfg.jobTitleLabel}</span>
                  <input type="text" value={e.jobTitle} onChange={(ev) => update(idx, { jobTitle: ev.target.value })} placeholder={cfg.jobTitlePlaceholder} />
                </label>
                <label className="cv-edit-field">
                  <span>{cfg.companyLabel}</span>
                  <input type="text" value={e.company} onChange={(ev) => update(idx, { company: ev.target.value })} placeholder={cfg.companyPlaceholder} />
                </label>
                <label className="cv-edit-field">
                  <span>{cfg.locationLabel}</span>
                  <input type="text" value={e.location} onChange={(ev) => update(idx, { location: ev.target.value })} placeholder={cfg.locationPlaceholder} />
                </label>
              </div>
              <DateModeFields value={e} onChange={(patch) => update(idx, patch)} />
              <label className="cv-edit-field">
                <span>{cfg.bulletsLabel}</span>
                <textarea className="cv-textarea" rows={4} value={e.bulletsText} onChange={(ev) => update(idx, { bulletsText: ev.target.value })} />
              </label>
              <div className="cv-edit-foot">
                <button type="button" className="cv-act-btn" onClick={() => setDraft(draft.filter((_, i) => i !== idx))}>{cfg.removeLabel}</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, { ...EMPTY_EXP }])}>{cfg.addLabel}</button>
          </div>
        </div>
      ) : entries.length > 0 ? (
        <div className="cv-timeline">
          {entries.map((e, i) => {
            const period = [e.date, e.duration].filter(Boolean).join(" · ");
            return (
              <article key={i} className="cv-tl-item">
                <div className="cv-tl-track" aria-hidden="true">
                  <span className="cv-tl-dot" />
                </div>
                <div className="cv-tl-content">
                  <div className="cv-exp-head">
                    <div className="cv-exp-primary">
                      <h4>{hl(e.jobTitle)}</h4>
                      {(e.company || e.location) && (
                        <div className="cv-exp-meta">
                          {e.company && <span className="cv-company">{hl(e.company)}</span>}
                          {e.company && e.location && <span className="cv-sep" aria-hidden="true">·</span>}
                          {e.location && <span className="cv-loc"><Icon name="pin" />{e.location}</span>}
                        </div>
                      )}
                    </div>
                    {period && <span className="cv-date-pill">{period}</span>}
                  </div>
                  {e.notes?.map((n, k) => <p key={k} className="cv-note-line">{hl(n)}</p>)}
                  {e.bullets?.length > 0 && (
                    <ul className="cv-bullets">
                      {e.bullets.map((b, k) => <li key={k}>{hl(b)}</li>)}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="cv-empty">{cfg.emptyText}</p>
      )}
    </SectionCard>
  );
}
