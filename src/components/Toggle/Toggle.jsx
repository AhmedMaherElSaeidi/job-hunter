import "./Toggle.scss";

/** A labelled on/off switch row. `hint` is an optional second line. Wrap several in a `.toggles` div to stack them. */
export default function Toggle({ label, hint, checked, onChange, disabled = false }) {
  return (
    <label className="toggle">
      <span className="toggle-text">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
