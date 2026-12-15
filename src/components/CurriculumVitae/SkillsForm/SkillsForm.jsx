import { createSkillGroup } from '../../../utils/cvFactories';
import Field from '../Field/Field';

export default function SkillsForm({ items, actions }) {
  const { addItem, updateItem, removeItem } = actions;
  const path = ['skills'];

  return (
    <div className="stack">
      {items.map((group) => (
        <div className="entry-card" key={group.id}>
          <div className="cv-grid cv-grid--skills">
            <Field label="Category (optional)">
              <input
                type="text"
                value={group.label}
                placeholder="Languages"
                onChange={(e) => updateItem(path, group.id, { label: e.target.value })}
              />
            </Field>
            <Field label="Skills">
              <input
                type="text"
                value={group.items}
                placeholder="JavaScript, React, SCSS"
                onChange={(e) => updateItem(path, group.id, { items: e.target.value })}
              />
            </Field>
            <button
              type="button"
              className="cv-btn cv-btn--danger"
              onClick={() => removeItem(path, group.id)}
            >
              Remove
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="cv-btn cv-btn--ghost"
        onClick={() => addItem(path, createSkillGroup())}
      >
        + Add skill group
      </button>
    </div>
  );
}
