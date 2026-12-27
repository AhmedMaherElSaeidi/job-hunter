import { useState } from "react";
import Icon from "../../../../Icon/Icon";
import DateModeFields from "../../../shared/DateModeFields/DateModeFields";
import LinksField from "../../../shared/LinksField/LinksField";
import CustomFieldSchemaEditor from "../../../shared/CustomFieldSchemaEditor/CustomFieldSchemaEditor";
import { GroupChipsEditor } from "../../../shared/ChipsList/ChipsList";
import { formatUrlDisplay, normalizeUrl } from "../../../../../utils/cvSections";
import { makeEmptyCustomEntry } from "../../../../../utils/additionalDrafts";

const isTitleField = (f) => f.type === "text" && /\btitle\b/i.test(f.label || "");

function FieldInput({ field, value, submitted, onChange }) {
  if (field.type === "date") {
    return (
      <div className="cv-edit-field">
        <span>{field.label}</span>
        <DateModeFields value={value || {}} onChange={(patch) => onChange({ ...(value || {}), ...patch })} />
      </div>
    );
  }

  if (field.type === "links") {
    return <LinksField label={field.label} links={value} onChange={onChange} />;
  }

  if (field.type === "tags") {
    const items = Array.isArray(value)
      ? value
      : String(value || "").split(",").map((s) => s.trim()).filter(Boolean);
    return (
      <div className="cv-edit-field">
        <span>{field.label}</span>
        <GroupChipsEditor
          items={items}
          placeholder={`Add ${field.label.toLowerCase()}...`}
          itemPlaceholder={field.label || "Keyword"}
          onChange={onChange}
        />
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

  const req = isTitleField(field);
  const invalid = req && submitted && !String(value || "").trim();

  return (
    <label className={`cv-edit-field${invalid ? " is-invalid" : ""}`}>
      <span>{field.label}{req && <span className="cv-req" aria-hidden="true">*</span>}</span>
      <input
        type="text"
        required={req}
        aria-invalid={invalid || undefined}
        value={String(value || "")}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.label}
      />
    </label>
  );
}

function CustomFieldValue({ field, value, hl, profileSkills = {} }) {
  if (!value || (Array.isArray(value) && !value.length)) return null;

  if (field.type === "bullets") {
    return (
      <ul className="cv-bullets">
        {value.map((b, k) => <li key={k}>{hl(b)}</li>)}
      </ul>
    );
  }

  if (field.type === "tags") {
    return (
      <div className="cv-skill-group inline cv-custom-chips">
        {field.label && <span className="cv-skill-cat">{field.label}:</span>}
        <div className="cv-chips">
          {value.map((tag, k) => (
            <span key={k} className={tag.toLowerCase() in profileSkills ? "cv-chip hit" : "cv-chip"}>{tag}</span>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === "textarea") {
    return <p className="cv-note-line">{hl(value)}</p>;
  }

  return <p className="cv-note-line"><b>{field.label}:</b> {hl(value)}</p>;
}

function Editor({ draft, setDraft, config, submitted }) {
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
              submitted={submitted}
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

function View({ section, config, hl, profileSkills = {} }) {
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
            {bodyFields.map((f) => (
              <CustomFieldValue key={f.id} field={f} value={values[f.id]} hl={hl} profileSkills={profileSkills} />
            ))}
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
