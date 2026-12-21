import { useState } from "react";
import Icon from "../../Icon/Icon";
import { DEFAULT_NEW_FIELDS, ENTRY_FIELD_OPTIONS, NEW_SECTION_KINDS } from "../../../constants/cvSectionTypes";
import "./AddSectionBar.scss";

/**
 * Adds a section to the CV: quick-add buttons for the usual ones, and a field to name your own.
 * For your own section you choose what it holds (entries, certificates, languages, tags or text) and,
 * for entries, which optional parts it has (date, URLs, details).
 *   presets      [title, kind] pairs that are not on the CV yet
 *   missingCore  [title, add] pairs for the built-in sections that were removed
 *   onAdd        ({ title, kind, fields }) -> adds the section
 */
export default function AddSectionBar({ presets, missingCore, onAdd }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("entries");
  const [fields, setFields] = useState({ ...DEFAULT_NEW_FIELDS });

  const canAdd = title.trim().length > 0;
  const hint = NEW_SECTION_KINDS.find((k) => k.value === kind)?.hint;

  const submit = () => {
    if (!canAdd) return;
    onAdd({ title, kind, fields: kind === "entries" ? fields : undefined });
    setTitle("");
  };

  return (
    <div className="panel add-sec">
      {(missingCore.length > 0 || presets.length > 0) && (
        <div className="add-sec-presets">
          <span className="note">Quick add:</span>
          {missingCore.map(([t, add]) => (
            <button key={t} type="button" className="add-sec-chip" onClick={add}>+ {t}</button>
          ))}
          {presets.map(([t, k]) => (
            <button key={t} type="button" className="add-sec-chip" onClick={() => onAdd({ title: t, kind: k })}>+ {t}</button>
          ))}
        </div>
      )}

      <div className="add-sec-field">
        <Icon name="layers" />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Name your own section, e.g. Research"
          aria-label="New section name"
        />
        <button type="button" className="add-sec-go" disabled={!canAdd} onClick={submit}>
          <span aria-hidden="true">+</span>
          <span>Add section</span>
        </button>
      </div>

      <div className="add-sec-parts">
        <div className="add-sec-kinds" role="radiogroup" aria-label="What the section holds">
          {NEW_SECTION_KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              role="radio"
              aria-checked={kind === k.value}
              className={kind === k.value ? "add-sec-kind on" : "add-sec-kind"}
              onClick={() => setKind(k.value)}
            >
              {k.label}
            </button>
          ))}
        </div>
        <p className="note add-sec-hint">{hint}</p>

        {kind === "entries" && (
          <div className="add-sec-checks" role="group" aria-label="Parts of each entry">
            <span className="add-sec-checks-label">Each entry has</span>
            <label className="add-sec-check is-fixed"><input type="checkbox" checked disabled readOnly /><span>Title</span></label>
            {ENTRY_FIELD_OPTIONS.map((f) => (
              <label key={f.key} className="add-sec-check">
                <input type="checkbox" checked={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.checked })} />
                <span>{f.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
