import { useState } from "react";
import Icon from "../../Icon/Icon";
import CustomFieldSchemaEditor from "../shared/CustomFieldSchemaEditor/CustomFieldSchemaEditor";
import { createDefaultCustomFields } from "../../../constants/cvSectionTypes";
import "./AddSectionBar.scss";

/**
 * Adds a section to the CV: quick-add buttons for the usual ones, and a builder to name your own
 * section and define the dynamic fields it holds.
 *   presets      [title, kind] pairs that are not on the CV yet
 *   missingCore  [title, add] pairs for the built-in sections that were removed
 *   onAdd        ({ title, kind, fields, custom }) -> adds the section
 */
export default function AddSectionBar({ presets, missingCore, onAdd }) {
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState(() => createDefaultCustomFields());

  const cleanFields = fields
    .map((f) => ({ id: f.id, label: f.label.trim(), type: f.type }))
    .filter((f) => f.label);

  const canAdd = title.trim().length > 0 && cleanFields.length > 0;

  const submit = () => {
    if (!canAdd) return;
    onAdd({
      title,
      kind: "entries",
      custom: true,
      fields: cleanFields,
    });
    setTitle("");
    setFields(createDefaultCustomFields());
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

      <label htmlFor="add-sec-title" className="add-sec-label">
        Section title<span className="cv-req" aria-hidden="true">*</span>
      </label>
      <div className="add-sec-field">
        <Icon name="layers" />
        <input
          id="add-sec-title"
          type="text"
          required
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

      <CustomFieldSchemaEditor fields={fields} onChange={setFields} />
    </div>
  );
}
