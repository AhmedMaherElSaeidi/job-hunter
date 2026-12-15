import { createEntry } from '../../../utils/cvFactories';
import Field from '../Field/Field';
import MonthYearInput from '../MonthYearInput/MonthYearInput';

/**
 * One template for both Work Experience and Internships.
 * `listKey` decides which list in the CV state it edits.
 */
export default function EntryListForm({
  listKey,
  items,
  actions,
  roleLabel = 'Job title',
  addLabel = 'Add experience',
  currentLabel = 'I currently work here',
}) {
  const { addItem, updateItem, removeItem } = actions;
  const path = [listKey];
  const patch = (id, changes) => updateItem(path, id, changes);

  return (
    <div className="stack">
      {items.map((item, index) => (
        <article className="entry-card" key={item.id}>
          <header className="entry-card__header">
            <strong>{item.role || item.company || `Entry ${index + 1}`}</strong>
            <button
              type="button"
              className="cv-btn cv-btn--danger"
              onClick={() => removeItem(path, item.id)}
            >
              Remove
            </button>
          </header>

          <div className="cv-grid">
            <Field label={roleLabel}>
              <input
                type="text"
                value={item.role}
                onChange={(e) => patch(item.id, { role: e.target.value })}
              />
            </Field>
            <Field label="Company">
              <input
                type="text"
                value={item.company}
                onChange={(e) => patch(item.id, { company: e.target.value })}
              />
            </Field>
            <Field label="Location">
              <input
                type="text"
                value={item.location}
                onChange={(e) => patch(item.id, { location: e.target.value })}
              />
            </Field>
            <MonthYearInput
              label="Start"
              value={item.from}
              onChange={(from) => patch(item.id, { from })}
            />
            <MonthYearInput
              label="End"
              value={item.to}
              disabled={item.current}
              onChange={(to) => patch(item.id, { to })}
            />
            <label className="cv-check">
              <input
                type="checkbox"
                checked={item.current}
                onChange={(e) => patch(item.id, { current: e.target.checked })}
              />
              {currentLabel}
            </label>
          </div>

          <Field label="Responsibilities & achievements" hint="One bullet per line.">
            <textarea
              rows={5}
              value={item.bullets}
              onChange={(e) => patch(item.id, { bullets: e.target.value })}
            />
          </Field>
        </article>
      ))}

      <button
        type="button"
        className="cv-btn cv-btn--ghost"
        onClick={() => addItem(path, createEntry())}
      >
        + {addLabel}
      </button>
    </div>
  );
}
