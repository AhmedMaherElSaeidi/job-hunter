import { useState } from "react";
import Icon from "../../../../Icon/Icon";
import DateModeFields from "../../../shared/DateModeFields/DateModeFields";
import CustomFieldSchemaEditor from "../../../shared/CustomFieldSchemaEditor/CustomFieldSchemaEditor";
import { formatUrlDisplay, normalizeUrl } from "../../../../../utils/cvSections";
import { makeEmptyCustomEntry } from "../../../../../utils/additionalDrafts";

function FieldInput({ field, value, onChange }) {
  if (field.type === "date") {
    return (
      <div className="cv-edit-field">
        <span>{field.label}</span>
        <DateModeFields value={value || {}} onChange={(patch) => onChange({ ...(value || {}), ...patch })} />
      </div>
    );
  }

  if (field.type === "links") {
    const links = Array.isArray(value) && value.length ? value : [""];
    return (
      <div className="cv-edit-links">
        <span className="cv-field-label">{field.label}</span>
        {links.map((link, li) => (
          <div key={li} className="cv-edit-link-row">
            <input
              type="text"
              value={link}
              onChange={(e) => onChange(links.map((x, k) => (k === li ? e.target.value : x)))}
              placeholder="https://..."
            />
            <button
              type="button"
              className="cv-act-btn"
              onClick={() => {
                const next = links.filter((_, k) => k !== li);
                onChange(next.length ? next : [""]);
              }}
            >
              Remove
            </button>
          </div>
        ))}
        <div>
          <button type="button" className="cv-act-btn" onClick={() => onChange([...links, ""])}>+ Add URL</button>
        </div>
      </div>
    );
  }

  if (field.type === "bullets" || field.type === "textarea") {
    const text = String(value || "");
    return (
      <label className="cv-edit-field">
        <span>{field.type === "bullets" ? `${field.label} (one per line)` : field.label}</span>
        <textarea
          className="cv-textarea"
          rows={Math.min(5, Math.max(2, text.split("\n").length))}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.type === "bullets" ? "One item per line" : field.label}
        />
      </label>
    );
  }

  return (
    <label className="cv-edit-field">
      <span>{field.label}</span>
      <input
        type="text"
        value={String(value || "")}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.type === "tags" ? "Comma-separated items" : field.label}
      />
    </label>
  );
}

function Editor({ draft, setDraft, config }) {
  const [editingFields, setEditingFields] = useState(false);
  const fields = draft.fieldsDraft || [];

  const updateValue = (ei, fieldId, nextVal) => {
    setDraft({
      ...draft,
      entriesDraft: draft.entriesDraft.map((entry, idx) =>
        idx === ei ? { ...entry, values: { ...entry.values, [fieldId]: nextVal } } : entry
      ),
    });
  };

  const removeEntry = (ei) => {
    setDraft({ ...draft, entriesDraft: draft.entriesDraft.filter((_, idx) => idx !== ei) });
  };

  return (
    <>
      <div className="cv-edit-foot">
        <button type="button" className="cv-act-btn" onClick={() => setEditingFields((v) => !v)}>
          {editingFields ? "Done editing fields" : "Customize fields"}
        </button>
      </div>
      {editingFields && (
        <CustomFieldSchemaEditor
          fields={fields}
          onChange={(nextFields) => setDraft({ ...draft, fieldsDraft: nextFields })}
        />
      )}
      {draft.entriesDraft.map((entry, ei) => (
        <div key={ei} className="cv-edit-entry">
          {fields.map((field) => (
            <FieldInput
              key={field.id}
              field={field}
              value={entry.values?.[field.id]}
              onChange={(val) => updateValue(ei, field.id, val)}
            />
          ))}
          <div className="cv-edit-foot">
            <button type="button" className="cv-act-btn" onClick={() => removeEntry(ei)}>{config.removeLabel}</button>
          </div>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="cv-act-btn"
          onClick={() => setDraft({ ...draft, entriesDraft: [...draft.entriesDraft, makeEmptyCustomEntry(fields)] })}
        >
          {config.addLabel}
        </button>
      </div>
    </>
  );
}

function View({ section, config, hl }) {
  const entries = section.entries || [];
  if (entries.length === 0) return <p className="cv-empty">{config.emptyText}</p>;
  const fields = section.fields || [];

  return (
    <div className="cv-add-entries">
      {entries.map((entry, ei) => {
        const values = entry.values || {};
        const primaryText = fields.find((f) => f.type === "text" && values[f.id]);
        const primaryDate = fields.find((f) => f.type === "date" && values[f.id]);
        const linkFields = fields.filter((f) => f.type === "links" && Array.isArray(values[f.id]) && values[f.id].length > 0);
        const allLinks = linkFields.flatMap((f) => values[f.id]);

        const bodyFields = fields.filter((f) => f !== primaryText && f !== primaryDate && f.type !== "links");

        return (
          <article key={ei} className="cv-add-entry">
            {(primaryText || primaryDate || allLinks.length > 0) && (
              <div className="cv-exp-head">
                <div className="cv-add-title-wrap">
                  {primaryText && <h5>{hl(values[primaryText.id])}</h5>}
                  {allLinks.length > 0 && (
                    <div className="cv-link-pills">
                      <span className="cv-link-prefix">{linkFields.length === 1 ? `${linkFields[0].label}:` : "URL:"}</span>
                      {allLinks.map((u, li) => (
                        <a key={li} className="cv-link-pill" href={normalizeUrl(u)} target="_blank" rel="noreferrer">
                          <Icon name="link" />
                          <span>{formatUrlDisplay(u)}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                {primaryDate && <span className="cv-date-pill">{values[primaryDate.id]}</span>}
              </div>
            )}
            {bodyFields.map((f) => {
              const val = values[f.id];
              if (!val || (Array.isArray(val) && !val.length)) return null;
              if (f.type === "bullets") {
                return (
                  <ul key={f.id} className="cv-bullets">
                    {val.map((b, k) => <li key={k}>{hl(b)}</li>)}
                  </ul>
                );
              }
              if (f.type === "tags") {
                return (
                  <div key={f.id} className="cv-skill-group inline">
                    <span className="cv-skill-cat">{f.label}:</span>
                    <div className="cv-chips">
                      {val.map((tag, k) => <span key={k} className="cv-chip">{tag}</span>)}
                    </div>
                  </div>
                );
              }
              if (f.type === "textarea") {
                return <p key={f.id} className="cv-note-line">{hl(val)}</p>;
              }
              return <p key={f.id} className="cv-note-line"><b>{f.label}:</b> {hl(val)}</p>;
            })}
          </article>
        );
      })}
    </div>
  );
}

/** Body of a dynamic user-defined custom fields section. */
export default function CustomFieldsBody({ editing, ...props }) {
  return editing ? <Editor {...props} /> : <View {...props} />;
}
