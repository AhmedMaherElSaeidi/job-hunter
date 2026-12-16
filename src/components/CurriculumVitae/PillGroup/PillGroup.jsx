import "./PillGroup.scss";

/** A small segmented control: one pill per option, the selected one is highlighted. */
export default function PillGroup({ label, options, value, onChange }) {
    return (
        <div className="cv-pill-field">
            {label && <span className="cv-pill-label">{label}</span>}
            <div className="cv-pills" role="radiogroup" aria-label={label}>
                {options.map((o) => (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={value === o.value}
                        className={value === o.value ? "cv-pill on" : "cv-pill"}
                        onClick={() => onChange(o.value)}
                    >
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}