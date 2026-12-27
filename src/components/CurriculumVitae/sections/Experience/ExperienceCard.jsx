import { useState } from "react";
import Icon from "../../../Icon/Icon";
import SectionCard from "../../shared/SectionCard/SectionCard";
import DateModeFields from "../../shared/DateModeFields/DateModeFields";
import SortableGroups from "../../shared/SortableGroups/SortableGroups";
import { calcDuration, formatEducationDate, parseEducationDate } from "../../../../utils/cvSections";
import { sortByRecency } from "../../../../utils/cvRecency";
import { EMPTY_EXP, EXPERIENCE_CONFIG } from "./experienceConfig";
import "./ExperienceCard.scss";

let nextExpUid = 0;
const withUid = (e) => ({ ...e, _uid: e._uid || `exp-${++nextExpUid}` });
const isRecencyOrder = (list) => {
  const sorted = sortByRecency(list, (e) => e.date);
  return list.every((item, i) => item === sorted[i]);
};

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
  const [draggedInEdit, setDraggedInEdit] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const startEdit = () => {
    const list = entries.map((e) =>
      withUid({
        ...e,
        ...parseEducationDate(e.date),
        bulletsText: [...(e.notes || []), ...(e.bullets || [])].join("\n"),
      })
    );
    setDraft(list.length ? list : [withUid({ ...EMPTY_EXP })]);
    setDraggedInEdit(false);
    setSubmitted(false);
    setError("");
    setEditing(true);
  };

  const save = () => {
    if (draft.length > 0 && draft.some((e) => !e.jobTitle.trim())) {
      setSubmitted(true);
      setError(`${cfg.jobTitleLabel} is required.`);
      return;
    }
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

    // Keep explicit drag order when the user reordered items; otherwise default to newest `to` date first.
    const next = !draggedInEdit && isRecencyOrder(entries) ? sortByRecency(cleaned, (e) => e.date) : cleaned;
    onSave(next);
    setEditing(false);
  };

  const update = (idx, patch) => {
    if (error) setError("");
    setDraft(draft.map((e, i) => (i === idx ? { ...e, ...patch } : e)));
  };

  return (
    <SectionCard handle={handle} icon={cfg.icon} title={cfg.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {error && <p className="cv-form-err" role="alert">{error}</p>}
          <SortableGroups
            items={draft}
            label="entry"
            getId={(e, i) => e._uid || `exp-${i}`}
            onReorder={(next) => {
              setDraggedInEdit(true);
              setDraft(next);
            }}
          >
            {(e, idx, itemHandle) => (
              <div className="cv-edit-entry">
                {itemHandle && (
                  <div className="cv-edit-group-head">
                    {itemHandle}
                    <span>Entry {idx + 1}</span>
                  </div>
                )}
                <div className="cv-edit-grid two">
                  <label className={`cv-edit-field${submitted && !e.jobTitle.trim() ? " is-invalid" : ""}`}>
                    <span>{cfg.jobTitleLabel}<span className="cv-req" aria-hidden="true">*</span></span>
                    <input
                      type="text"
                      required
                      aria-invalid={(submitted && !e.jobTitle.trim()) || undefined}
                      value={e.jobTitle}
                      onChange={(ev) => update(idx, { jobTitle: ev.target.value })}
                      placeholder={cfg.jobTitlePlaceholder}
                    />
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
            )}
          </SortableGroups>
          <div>
            <button type="button" className="cv-act-btn" onClick={() => setDraft([...draft, withUid({ ...EMPTY_EXP })])}>{cfg.addLabel}</button>
          </div>
        </div>
      ) : entries.length > 0 ? (
        <div className="cv-timeline">
          <SortableGroups items={entries} label="entry" onReorder={onSave}>
            {(e, _i, itemHandle) => {
              const period = [e.date, e.duration].filter(Boolean).join(" · ");
              return (
                <article className="cv-tl-item">
                  <div className="cv-tl-track" aria-hidden="true">
                    <span className="cv-tl-dot" />
                  </div>
                  <div className="cv-tl-content">
                    <div className="cv-exp-head">
                      <div className={itemHandle ? "cv-exp-title-row" : "cv-exp-primary"}>
                        {itemHandle}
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
            }}
          </SortableGroups>
        </div>
      ) : (
        <p className="cv-empty">{cfg.emptyText}</p>
      )}
    </SectionCard>
  );
}
