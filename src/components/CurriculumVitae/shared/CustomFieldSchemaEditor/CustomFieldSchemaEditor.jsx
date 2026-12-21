import Icon from "../../../Icon/Icon";
import SortableGroups from "../SortableGroups/SortableGroups";
import { CUSTOM_FIELD_TYPES } from "../../../../constants/cvSectionTypes";
import "./CustomFieldSchemaEditor.scss";

/**
 * Dynamic field schema builder: lets the user name any field, pick its input type, and drag to reorder fields.
 * Used both when creating a new section in AddSectionBar and when customizing fields in CustomFieldsBody.
 */
export default function CustomFieldSchemaEditor({ fields, onChange, title = "Entry fields", addLabel = "+ Add field" }) {
  const updateField = (idx, patch) =>
    onChange(fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)));

  const removeField = (idx) => {
    if (fields.length <= 1) return;
    onChange(fields.filter((_, i) => i !== idx));
  };

  const addField = () => {
    const id = `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    onChange([...fields, { id, label: "", type: "text" }]);
  };

  return (
    <div className="custom-fields-box">
      <div className="custom-fields-head">
        <span className="custom-fields-title">{title}</span>
        <button type="button" className="cv-act-btn" onClick={addField}>
          {addLabel}
        </button>
      </div>
      <div className="custom-fields-list">
        <SortableGroups items={fields} label="field" getId={(f) => f.id} onReorder={onChange}>
          {(field, idx, handle) => (
            <div className="custom-field-row">
              {handle}
              <input
                type="text"
                value={field.label}
                onChange={(e) => updateField(idx, { label: e.target.value })}
                placeholder={`Field ${idx + 1} name (e.g. Title, Role, Provider...)`}
                aria-label={`Field ${idx + 1} name`}
              />
              <select
                value={field.type}
                onChange={(e) => updateField(idx, { type: e.target.value })}
                aria-label={`Field ${idx + 1} type`}
              >
                {CUSTOM_FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <button
                type="button"
                className="custom-field-remove"
                disabled={fields.length <= 1}
                onClick={() => removeField(idx)}
                aria-label={`Remove field ${idx + 1}`}
                title="Remove field"
              >
                <Icon name="trash" />
                <span>Remove</span>
              </button>
            </div>
          )}
        </SortableGroups>
      </div>
    </div>
  );
}
