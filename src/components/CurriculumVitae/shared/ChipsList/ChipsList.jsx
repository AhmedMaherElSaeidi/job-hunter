import { useRef } from "react";
import Icon from "../../../Icon/Icon";
import SortableGroups from "../SortableGroups/SortableGroups";
import "./ChipsList.scss";

function ensureTrailingEmpty(items) {
  const list = [...(items || [])];
  while (list.length >= 2 && !list[list.length - 1] && !list[list.length - 2]) {
    list.pop();
  }
  if (list.length === 0 || list[list.length - 1] !== "") {
    list.push("");
  }
  return list;
}

export function GroupChipsEditor({ items, placeholder, itemPlaceholder = "Skill", onChange }) {
  const inputRefs = useRef([]);
  const list = ensureTrailingEmpty(items);

  const focusIndex = (idx) => {
    requestAnimationFrame(() => inputRefs.current[idx]?.focus());
  };

  const updateChip = (idx, rawValue) => {
    if (rawValue.includes(",")) {
      const parts = rawValue.split(",").map((p) => p.trimStart());
      const next = [...list.slice(0, idx), ...parts, ...list.slice(idx + 1)];
      const normalized = ensureTrailingEmpty(next);
      onChange(normalized);
      focusIndex(Math.min(idx + parts.length - (parts.at(-1) === "" ? 1 : 0), normalized.length - 1));
      return;
    }

    const next = list.map((v, i) => (i === idx ? rawValue : v));
    onChange(ensureTrailingEmpty(next));
  };

  const removeChip = (idx) => {
    const next = list.filter((_, i) => i !== idx);
    onChange(ensureTrailingEmpty(next));
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (idx < list.length - 1) focusIndex(idx + 1);
    } else if (e.key === "Backspace" && !list[idx] && idx > 0 && idx < list.length - 1) {
      e.preventDefault();
      removeChip(idx);
      focusIndex(idx - 1);
    }
  };

  return (
    <div className="cv-chip-inputs">
      {list.map((value, ci) => {
        const isLast = ci === list.length - 1;
        const canRemove = Boolean(value.trim()) || !isLast;
        return (
          <div key={ci} className={`cv-chip-input-wrap${value.trim() ? " filled" : ""}`}>
            <input
              ref={(el) => { inputRefs.current[ci] = el; }}
              type="text"
              className="cv-chip-input"
              value={value}
              onChange={(e) => updateChip(ci, e.target.value)}
              onKeyDown={(e) => handleKeyDown(ci, e)}
              placeholder={isLast ? placeholder : itemPlaceholder}
              aria-label={isLast ? placeholder : `Chip ${ci + 1}`}
            />
            {canRemove && (
              <button
                type="button"
                className="cv-chip-del"
                aria-label={`Remove ${value.trim() || `chip ${ci + 1}`}`}
                onClick={() => removeChip(ci)}
              >
                <Icon name="x" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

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
  itemsPlaceholder = "Add item...",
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
            <GroupChipsEditor
              items={g.items}
              placeholder={itemsPlaceholder}
              onChange={(items) => updateGroup(idx, { items })}
            />
          </div>
        )}
      </SortableGroups>
      {allowAddRemove && (
        <div>
          <button type="button" className="cv-act-btn" onClick={() => onChange([...groups, { label: "", items: [""] }])}>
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
