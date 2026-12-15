/** A list of single-line inputs with add / remove. Used for phones, emails and additional items. */
export default function RepeatableInputs({
  label,
  items,
  type = 'text',
  placeholder,
  addLabel,
  onAdd,
  onChange,
  onRemove,
}) {
  return (
    <div className="repeatable">
      <span className="cv-field__label">{label}</span>
      {items.map((item, index) => (
        <div className="repeatable__row" key={item.id}>
          <input
            type={type}
            value={item.value}
            placeholder={placeholder}
            aria-label={`${label} ${index + 1}`}
            onChange={(e) => onChange(item.id, e.target.value)}
          />
          <button
            type="button"
            className="cv-btn cv-btn--icon"
            aria-label={`Remove ${label} ${index + 1}`}
            onClick={() => onRemove(item.id)}
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="cv-btn cv-btn--ghost" onClick={onAdd}>
        + {addLabel}
      </button>
    </div>
  );
}
