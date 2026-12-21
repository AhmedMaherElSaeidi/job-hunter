/** Repeatable URL list editor shared by EntriesBody and CustomFieldsBody. */
export default function LinksField({ label = "URLs", links, onChange }) {
  const rows = Array.isArray(links) && links.length ? links : [""];

  const updateLink = (index, value) =>
    onChange(rows.map((item, i) => (i === index ? value : item)));

  const removeLink = (index) => {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length ? next : [""]);
  };

  return (
    <div className="cv-edit-links">
      <span className="cv-field-label">{label}</span>
      {rows.map((link, i) => (
        <div key={i} className="cv-edit-link-row">
          <input
            type="text"
            value={link}
            onChange={(e) => updateLink(i, e.target.value)}
            placeholder="https://..."
          />
          <button type="button" className="cv-act-btn" onClick={() => removeLink(i)}>
            Remove
          </button>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={() => onChange([...rows, ""])}>
          + Add URL
        </button>
      </div>
    </div>
  );
}
