import { EDUCATION_DATE_MODE, EDUCATION_DATE_MODE_OPTIONS } from '../../../constants/cvConstants';
import { createEducation } from '../../../utils/cvFactories';
import Field from '../Field/Field';
import MonthYearInput from '../MonthYearInput/MonthYearInput';

export default function EducationForm({ items, actions }) {
  const { addItem, updateItem, removeItem } = actions;
  const path = ['education'];
  const patch = (id, changes) => updateItem(path, id, changes);

  return (
    <div className="stack">
      {items.map((item, index) => (
        <article className="entry-card" key={item.id}>
          <header className="entry-card__header">
            <strong>{item.degree || item.institution || `Education ${index + 1}`}</strong>
            <button
              type="button"
              className="cv-btn cv-btn--danger"
              onClick={() => removeItem(path, item.id)}
            >
              Remove
            </button>
          </header>

          <div className="cv-grid">
            <Field label="Degree / program">
              <input
                type="text"
                value={item.degree}
                onChange={(e) => patch(item.id, { degree: e.target.value })}
              />
            </Field>
            <Field label="Institution">
              <input
                type="text"
                value={item.institution}
                onChange={(e) => patch(item.id, { institution: e.target.value })}
              />
            </Field>
            <Field label="Location">
              <input
                type="text"
                value={item.location}
                onChange={(e) => patch(item.id, { location: e.target.value })}
              />
            </Field>
          </div>

          <div className="cv-grid">
            <Field label="Date format">
              <select
                value={item.dateMode}
                onChange={(e) => patch(item.id, { dateMode: e.target.value })}
              >
                {EDUCATION_DATE_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            {item.dateMode === EDUCATION_DATE_MODE.YEAR && (
              <MonthYearInput
                yearOnly
                label="Graduation year"
                value={item.gradDate}
                onChange={(gradDate) => patch(item.id, { gradDate })}
              />
            )}

            {item.dateMode === EDUCATION_DATE_MODE.MONTH_YEAR && (
              <MonthYearInput
                label="Graduation date"
                value={item.gradDate}
                onChange={(gradDate) => patch(item.id, { gradDate })}
              />
            )}

            {item.dateMode === EDUCATION_DATE_MODE.RANGE && (
              <>
                <MonthYearInput
                  label="From"
                  value={item.from}
                  onChange={(from) => patch(item.id, { from })}
                />
                <MonthYearInput
                  label="To"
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
                  Still studying
                </label>
              </>
            )}
          </div>

          <Field label="Details (optional)" hint="GPA, honors, thesis…">
            <input
              type="text"
              value={item.details}
              onChange={(e) => patch(item.id, { details: e.target.value })}
            />
          </Field>
        </article>
      ))}

      <button
        type="button"
        className="cv-btn cv-btn--ghost"
        onClick={() => addItem(path, createEducation())}
      >
        + Add education
      </button>
    </div>
  );
}
