import SortableGroups from "../SortableGroups/SortableGroups";
import "./ChipsList.scss";

/**
 * Shared grouped-chips editor and viewer used by Skills and Chips-based additional sections.
 * Keeps exact `.cv-skill-groups`, `.cv-skill-group`, `.cv-chips`, and `.cv-chip` styles.
 */
export function ChipsEditor({
  groups,
  onChange,
  sortLabel = "group",
  allowCategory = false,
  allowAddRemove = false,
  categoryPlaceholder = "Category (optional)",
  itemsPlaceholder = "Comma-separated items",
  addLabel = "+ Add group",
}) {
  const updateGroup = (idx, patch) => onChange(groups.map((g, i) => (i === idx ? { ...g, ...patch } : g)));

  return (
    <div className="cv-edit-stack">
      <SortableGroups items={groups} label={sortLabel} onReorder={onChange}>
        {(g, idx, handle) => (
          <div className="cv-edit-group">
            {allowCategory ? (
              <div className="cv-edit-group-row">
                {handle}
                <input type="text" value={g.label} onChange={(e) => updateGroup(idx, { label: e.target.value })} placeholder={categoryPlaceholder} />
                {allowAddRemove && (
                  <button type="button" className="cv-act-btn" onClick={() => onChange(groups.filter((_, i) => i !== idx))}>Remove</button>
                )}
              </div>
            ) : (
              (handle || g.label) && (
                <div className="cv-edit-group-head">
                  {handle}
                  {g.label && <span className="cv-field-label">{g.label}</span>}
                </div>
              )
            )}
            <input
              type="text"
              value={g.raw}
              onChange={(e) => updateGroup(idx, { raw: e.target.value })}
              placeholder={itemsPlaceholder}
            />
          </div>
        )}
      </SortableGroups>
      {allowAddRemove && (
        <div>
          <button type="button" className="cv-act-btn" onClick={() => onChange([...groups, { label: "", raw: "" }])}>
            {addLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export function ChipsViewer({ groups, profileSkills, onReorder, sortLabel = "group", emptyText }) {
  if (!groups?.some((g) => g.items.length > 0)) return <p className="cv-empty">{emptyText}</p>;

  return (
    <div className="cv-skill-groups">
      <SortableGroups items={groups} label={sortLabel} onReorder={onReorder}>
        {(g, _i, handle) => (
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
