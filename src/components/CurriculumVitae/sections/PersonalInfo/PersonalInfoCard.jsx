import { useState } from "react";
import SectionCard from "../../shared/SectionCard/SectionCard";
import { LINK_KEYS, LINK_LABELS } from "../../../../constants/cvConstants";
import { formatUrlDisplay, normalizeUrl } from "../../../../utils/cvSections";
import { PERSONAL_INFO_CONFIG as CFG } from "./personalInfoConfig";
import "./PersonalInfoCard.scss";

const cleanList = (list) => [...new Set(list.map((v) => v.trim()).filter(Boolean))];
const withOneRow = (list) => (list?.length ? [...list] : [""]);

/** Several values of the same kind (emails, phone numbers) with add / remove. */
function ListField({ label, type, values, placeholder, addLabel, onChange, onAdd, onRemove }) {
  return (
    <div className="cv-edit-field">
      <span>{label}</span>
      {values.map((value, i) => (
        <div key={i} className="cv-edit-group-row">
          <input
            type={type}
            value={value}
            placeholder={placeholder}
            aria-label={`${label} ${i + 1}`}
            onChange={(e) => onChange(i, e.target.value)}
          />
          <button type="button" className="cv-act-btn" onClick={() => onRemove(i)}>Remove</button>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={onAdd}>{addLabel}</button>
      </div>
    </div>
  );
}

export default function PersonalInfoCard({ personal, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(personal);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const startEdit = () => {
    setDraft({
      ...personal,
      emails: withOneRow(personal.emails),
      phones: withOneRow(personal.phones),
      linkDisplay: Object.fromEntries(LINK_KEYS.map((k) => [k, { ...personal.linkDisplay[k] }])),
    });
    setSubmitted(false);
    setError("");
    setEditing(true);
  };

  const save = () => {
    if (!draft.title.trim()) {
      setSubmitted(true);
      setError("Title is required.");
      return;
    }
    onSave({
      fullName: draft.fullName.trim(),
      title: draft.title.trim(),
      location: draft.location.trim(),
      emails: cleanList(draft.emails),
      phones: cleanList(draft.phones),
      linkedin: draft.linkedin.trim(),
      github: draft.github.trim(),
      portfolio: draft.portfolio.trim(),
      linkDisplay: Object.fromEntries(
        LINK_KEYS.map((k) => [k, { asText: Boolean(draft.linkDisplay[k].asText), label: draft.linkDisplay[k].label.trim() }])
      ),
    });
    setEditing(false);
  };

  const setList = (key, idx, value) => setDraft({ ...draft, [key]: draft[key].map((v, i) => (i === idx ? value : v)) });
  const addToList = (key) => setDraft({ ...draft, [key]: [...draft[key], ""] });
  const removeFromList = (key, idx) => {
    const next = draft[key].filter((_, i) => i !== idx);
    setDraft({ ...draft, [key]: next.length ? next : [""] });
  };
  const setLinkDisplay = (key, patch) =>
    setDraft({ ...draft, linkDisplay: { ...draft.linkDisplay, [key]: { ...draft.linkDisplay[key], ...patch } } });

  const numbered = (label, list) => (list.length > 1 ? (_, i) => `${label} ${i + 1}` : () => label);
  const emailLabel = numbered(CFG.emails.itemLabel, personal.emails);
  const phoneLabel = numbered(CFG.phones.itemLabel, personal.phones);

  const fields = [
    personal.fullName && { label: "Full Name", value: personal.fullName },
    personal.title && { label: "Title", value: personal.title },
    personal.location && { label: "Location", value: personal.location },
    ...personal.phones.map((value, i) => ({ label: phoneLabel(value, i), value, href: `tel:${value.replace(/[^\d+]/g, "")}` })),
    ...personal.emails.map((value, i) => ({ label: emailLabel(value, i), value, href: `mailto:${value}` })),
    ...LINK_KEYS.filter((k) => personal[k]).map((k) => {
      const { asText, label } = personal.linkDisplay[k];
      return {
        label: LINK_LABELS[k],
        value: asText ? label || LINK_LABELS[k] : formatUrlDisplay(personal[k]),
        title: asText ? formatUrlDisplay(personal[k]) : undefined,
        href: normalizeUrl(personal[k]),
      };
    }),
  ].filter(Boolean);

  return (
    <SectionCard icon={CFG.icon} title={CFG.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <div className="cv-edit-stack">
          {error && <p className="cv-form-err" role="alert">{error}</p>}
          <div className="cv-edit-grid">
            {CFG.textFields.map(([key, label]) => {
              const req = key === "title";
              const invalid = req && submitted && !(draft[key] || "").trim();
              return (
                <label key={key} className={`cv-edit-field${invalid ? " is-invalid" : ""}`}>
                  <span>{label}{req && <span className="cv-req" aria-hidden="true">*</span>}</span>
                  <input
                    type="text"
                    required={req}
                    aria-invalid={invalid || undefined}
                    value={draft[key] || ""}
                    onChange={(e) => {
                      if (req && error) setError("");
                      setDraft({ ...draft, [key]: e.target.value });
                    }}
                    placeholder={label}
                  />
                </label>
              );
            })}
          </div>

          <div className="cv-edit-grid two">
            <ListField
              label={CFG.emails.label}
              type="email"
              values={draft.emails}
              placeholder={CFG.emails.placeholder}
              addLabel={CFG.emails.addLabel}
              onChange={(i, v) => setList("emails", i, v)}
              onAdd={() => addToList("emails")}
              onRemove={(i) => removeFromList("emails", i)}
            />
            <ListField
              label={CFG.phones.label}
              type="tel"
              values={draft.phones}
              placeholder={CFG.phones.placeholder}
              addLabel={CFG.phones.addLabel}
              onChange={(i, v) => setList("phones", i, v)}
              onAdd={() => addToList("phones")}
              onRemove={(i) => removeFromList("phones", i)}
            />
          </div>

          <div className="cv-edit-grid">
            {LINK_KEYS.map((key) => (
              <div key={key} className="cv-edit-link">
                <label className="cv-edit-field">
                  <span>{LINK_LABELS[key]}</span>
                  <input
                    type="text"
                    value={draft[key] || ""}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    placeholder={`${LINK_LABELS[key]} URL`}
                  />
                </label>
                <label className="cv-present-check">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.linkDisplay[key].asText)}
                    onChange={(e) => setLinkDisplay(key, { asText: e.target.checked })}
                  />
                  <span>Show as clickable text in the CV</span>
                </label>
                {draft.linkDisplay[key].asText && (
                  <label className="cv-edit-field">
                    <span>Link text</span>
                    <input
                      type="text"
                      value={draft.linkDisplay[key].label}
                      onChange={(e) => setLinkDisplay(key, { label: e.target.value })}
                      placeholder={LINK_LABELS[key]}
                    />
                  </label>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : fields.length > 0 ? (
        <div className="cv-info-grid">
          {fields.map((f, i) => (
            <div key={i} className="cv-field">
              <span className="cv-field-label">{f.label}</span>
              {f.href ? (
                <a
                  className="cv-field-link"
                  href={f.href}
                  title={f.title || f.value}
                  target={/^(mailto|tel):/.test(f.href) ? undefined : "_blank"}
                  rel="noreferrer"
                >
                  {f.value}
                </a>
              ) : (
                <span className="cv-field-val">{f.value}</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="cv-empty">{CFG.emptyText}</p>
      )}
    </SectionCard>
  );
}
