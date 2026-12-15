import { LINK_DEFAULT_LABELS, LINK_PLACEHOLDERS } from '../../../constants/cvConstants';
import Field from '../Field/Field';

/**
 * One profile link (LinkedIn / Portfolio / GitHub).
 * With "show as text" on, the CV prints a short clickable label instead of the URL.
 */
export default function LinkField({ linkKey, link, onChange }) {
  const defaultLabel = LINK_DEFAULT_LABELS[linkKey];
  return (
    <div className="link-field">
      <Field label={`${defaultLabel} URL`}>
        <input
          type="text"
          inputMode="url"
          value={link.url}
          placeholder={LINK_PLACEHOLDERS[linkKey]}
          onChange={(e) => onChange({ url: e.target.value })}
        />
      </Field>
      <label className="cv-check">
        <input
          type="checkbox"
          checked={link.asText}
          onChange={(e) => onChange({ asText: e.target.checked })}
        />
        Show as clickable text in the CV
      </label>
      {link.asText && (
        <Field label="Link text">
          <input
            type="text"
            value={link.label}
            placeholder={defaultLabel}
            onChange={(e) => onChange({ label: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
