// "text" sections: free paragraphs.


function Editor({ draft, setDraft }) {
  return <textarea className="cv-textarea" rows={4} value={draft.textDraft} onChange={(e) => setDraft({ ...draft, textDraft: e.target.value })} />;
}

function View({ section, hl }) {
  return section.paragraphs.length > 0 ? (
    <div className="cv-summary">
      {section.paragraphs.map((p, k) => <p key={k} className="cv-para">{hl(p)}</p>)}
    </div>
  ) : (
    <p className="cv-empty">No content added yet. Click Edit to write this section.</p>
  );
}

/** Body of an additional section: its editor while editing, otherwise its view. */
export default function TextBody({ editing, ...props }) {
  return editing ? <Editor {...props} /> : <View {...props} />;
}
