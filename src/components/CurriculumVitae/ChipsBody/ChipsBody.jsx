// "chips" sections: labelled groups of comma-separated items (Interests, ...). Groups can be dragged into order.
import SortableGroups from "../SortableGroups/SortableGroups";

function Editor({ draft, setDraft }) {
  return (
    <SortableGroups items={draft.groupsDraft} label="group" onReorder={(next) => setDraft({ ...draft, groupsDraft: next })}>
      {(g, gi, handle) => (
        <div className="cv-edit-group">
          {(handle || g.label) && (
            <div className="cv-edit-group-head">
              {handle}
              {g.label && <span className="cv-field-label">{g.label}</span>}
            </div>
          )}
          <input
            type="text"
            value={g.raw}
            onChange={(e) => setDraft({ ...draft, groupsDraft: draft.groupsDraft.map((x, k) => (k === gi ? { ...x, raw: e.target.value } : x)) })}
            placeholder="Comma-separated items"
          />
        </div>
      )}
    </SortableGroups>
  );
}

function View({ section, profileSkills, onSave }) {
  if (!section.groups.some((g) => g.items.length > 0)) return <p className="cv-empty">No items added yet. Click Edit to add items.</p>;
  return (
    <div className="cv-skill-groups">
      <SortableGroups items={section.groups} label="group" onReorder={(next) => onSave({ ...section, groups: next })}>
        {(g, _gi, handle) => (
          <div className="cv-skill-group inline">
            {handle}
            {g.label && <span className="cv-skill-cat">{g.label}:</span>}
            <div className="cv-chips">
              {g.items.map((item, k) => (
                <span key={k} className={item.toLowerCase() in profileSkills ? "cv-chip hit" : "cv-chip"}>{item}</span>
              ))}
            </div>
          </div>
        )}
      </SortableGroups>
    </div>
  );
}

/** Body of an additional section: its editor while editing, otherwise its view. */
export default function ChipsBody({ editing, ...props }) {
  return editing ? <Editor {...props} /> : <View {...props} />;
}
