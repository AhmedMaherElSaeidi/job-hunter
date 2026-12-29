import { useContext, useState } from "react";
import Icon from "../../../Icon/Icon";
import { SectionCollapseContext } from "./SectionCollapseContext";
import "./SectionCard.scss";

/** Unified CV section card with icon, title, and right-aligned edit/remove/save controls. `handle` is the drag handle of sortable sections. */
export default function SectionCard({ icon, title, editing = false, onEdit, onRemove, onSave, onCancel, handle = null, children }) {
  const fold = useContext(SectionCollapseContext);
  // A section being edited stays open. While a section is dragged, all of them are folded to their title.
  const collapsed = Boolean(fold && (fold.dragging || (fold.collapsed && !editing)));
  const displayTitle = fold?.customTitle || title;
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const startRename = () => {
    setTitleDraft(displayTitle);
    setRenaming(true);
  };

  const commitRename = () => {
    setRenaming(false);
    const trimmed = titleDraft.trim();
    if (!trimmed) return;
    fold?.onRename?.(trimmed === title ? "" : trimmed);
  };

  return (
    <section className={`panel cv-card${editing ? " is-editing" : ""}${collapsed ? " is-collapsed" : ""}`}>
      <header className="cv-card-head">
        <div className="cv-card-title">
          {handle}
          {fold && !fold.dragging && !editing && (
            <button
              type="button"
              className="cv-fold-btn"
              aria-expanded={!collapsed}
              aria-label={`${collapsed ? "Expand" : "Collapse"} ${displayTitle}`}
              title={collapsed ? "Expand" : "Collapse"}
              onClick={fold.toggle}
            >
              <Icon name="chevron" />
            </button>
          )}
          <span className="tile cv-tile"><Icon name={icon} /></span>
          {renaming ? (
            <input
              type="text"
              className="cv-rename-input"
              value={titleDraft}
              autoFocus
              aria-label="Section name"
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); commitRename(); }
                if (e.key === "Escape") setRenaming(false);
              }}
            />
          ) : (
            <>
              <h3>{displayTitle}</h3>
              {fold?.onRename && !fold.dragging && (
                <button
                  type="button"
                  className="cv-rename-btn"
                  aria-label={`Rename ${displayTitle}`}
                  title="Rename section"
                  onClick={startRename}
                >
                  <Icon name="pencil" />
                </button>
              )}
            </>
          )}
        </div>
        {!fold?.dragging && (
          <div className="cv-card-actions">
            {editing ? (
              <>
                <button type="button" className="cv-act-btn" onClick={onCancel}>Cancel</button>
                <button type="button" className="cv-act-btn primary" onClick={onSave}>
                  <Icon name="check" /><span>Save</span>
                </button>
              </>
            ) : (
              <>
                {onEdit && (
                  <button type="button" className="cv-edit-btn" onClick={onEdit} aria-label={`Edit ${displayTitle}`}>
                    <Icon name="pencil" /><span>Edit</span>
                  </button>
                )}
                {onRemove && (
                  <button type="button" className="cv-remove-btn" onClick={onRemove} aria-label={`Remove ${displayTitle}`} title={`Remove ${displayTitle}`}>
                    <Icon name="trash" /><span>Remove</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </header>
      <div className="cv-card-body" hidden={collapsed}>{children}</div>
    </section>
  );
}
