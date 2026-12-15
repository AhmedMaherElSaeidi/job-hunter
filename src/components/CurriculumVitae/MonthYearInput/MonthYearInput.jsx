import { MONTHS } from '../../../constants/cvConstants';

/**
 * Month + year picker that stores 'YYYY-MM' (or just 'YYYY').
 * Uses a select + text input instead of <input type="month"> so it also works in Safari.
 */
export default function MonthYearInput({
  label,
  value = '',
  onChange,
  yearOnly = false,
  disabled = false,
}) {
  const [year = '', month = ''] = value.split('-');
  const yearReady = /^\d{4}$/.test(year);

  const emit = (nextYear, nextMonth) => {
    if (!nextYear) return onChange('');
    return onChange(nextMonth && !yearOnly ? `${nextYear}-${nextMonth}` : nextYear);
  };

  return (
    <div className="cv-field" role="group" aria-label={label}>
      <span className="cv-field__label">{label}</span>
      <div className="month-year">
        {!yearOnly && (
          <select
            aria-label={`${label} month`}
            value={yearReady ? month : ''}
            disabled={disabled || !yearReady}
            onChange={(e) => emit(year, e.target.value)}
          >
            <option value="">Month</option>
            {MONTHS.map((name, index) => (
              <option key={name} value={String(index + 1).padStart(2, '0')}>
                {name}
              </option>
            ))}
          </select>
        )}
        <input
          aria-label={`${label} year`}
          type="text"
          inputMode="numeric"
          maxLength={4}
          placeholder="YYYY"
          value={year}
          disabled={disabled}
          onChange={(e) => emit(e.target.value.replace(/\D/g, ''), month)}
        />
      </div>
    </div>
  );
}
