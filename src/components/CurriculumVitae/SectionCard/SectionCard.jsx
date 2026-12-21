import { useContext, createContext } from "react";
import Icon from "../../Icon/Icon";
import "./SectionCard.scss";
import { } from "react";

/**
 * Lets a SectionCard fold up without every card having to pass props along.
 * Value: { collapsed, dragging, toggle } or null (the card then has no fold control, like Personal Information).
 *   collapsed  the user folded this section
 *   dragging   a section is being dragged, so every section is folded to its title
 */
export const SectionCollapseContext = createContext(null);

/** Unified CV section card with icon, title, and right-aligned edit/remove/save controls. `handle` is the drag handle of sortable sections. */
export default function SectionCard({ icon, title, editing = false, onEdit, onRemove, onSave, onCancel, handle = null, children }) {
  const fold = useContext(SectionCollapseContext);
  // A section being edited stays open. While a section is dragged, all of them are folded to their title.
  const collapsed = Boolean(fold && (fold.dragging || (fold.collapsed && !editing)));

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
              aria-label={`${collapsed ? "Expand" : "Collapse"} ${title}`}
              title={collapsed ? "Expand" : "Collapse"}
              onClick={fold.toggle}
            >
              <Icon name="chevron" />
            </button>
          )}
          <span className="tile cv-tile"><Icon name={icon} /></span>
          <h3>{title}</h3>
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
                  <button type="button" className="cv-edit-btn" onClick={onEdit} aria-label={`Edit ${title}`}>
                    <Icon name="pencil" /><span>Edit</span>
                  </button>
                )}
                {onRemove && (
                  <button type="button" className="cv-remove-btn" onClick={onRemove} aria-label={`Remove ${title}`} title={`Remove ${title}`}>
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
