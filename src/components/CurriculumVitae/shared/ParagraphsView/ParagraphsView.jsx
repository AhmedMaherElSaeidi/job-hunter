import "./ParagraphsView.scss";

/** Shared paragraphs editor and viewer used by Summary and Text additional sections. */
export function ParagraphsEditor({ value, onChange, rows = 4, placeholder }) {
  return (
    <textarea
      className="cv-textarea"
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

export function ParagraphsViewer({ paragraphs, hl, emptyText }) {
  if (!paragraphs?.length) return <p className="cv-empty">{emptyText}</p>;
  return (
    <div className="cv-summary">
      {paragraphs.map((p, i) => <p key={i} className="cv-para">{hl(p)}</p>)}
    </div>
  );
}
