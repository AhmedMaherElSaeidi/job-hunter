/** Label + control wrapper. Styles live in styles/_forms.scss. */
export default function Field({ label, hint, className = '', children }) {
  return (
    <label className={`cv-field ${className}`.trim()}>
      <span className="cv-field__label">{label}</span>
      {children}
      {hint ? <small className="cv-field__hint">{hint}</small> : null}
    </label>
  );
}
