import { useState } from "react";
import Icon from "../Icon/Icon";
import "./Card.scss";

/**
 * A panel with an icon tile, a title, an optional subtitle, and an optional right control.
 * With `collapsible`, a button in the header hides the body and keeps only the header (the subtitle stays as a summary).
 */
export default function Card({ icon, title, subtitle, action, children, className = "", tour, collapsible = false, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const shown = !collapsible || open;

  return (
    <section className={`panel card ${collapsible && !open ? "collapsed" : ""} ${className}`} data-tour={tour}>
      <header className="card-top">
        {icon && <span className="tile"><Icon name={icon} /></span>}
        <div className="grow">
          <h3>{title}</h3>
          {subtitle && <p className="note">{subtitle}</p>}
        </div>
        {action}
        {collapsible && (
          <button
            type="button"
            className="card-toggle"
            aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${title}`}
            title={open ? "Collapse" : "Expand"}
            onClick={() => setOpen(!open)}
          >
            <Icon name="chevron" className={open ? "up" : ""} />
          </button>
        )}
      </header>
      {shown && children}
    </section>
  );
}