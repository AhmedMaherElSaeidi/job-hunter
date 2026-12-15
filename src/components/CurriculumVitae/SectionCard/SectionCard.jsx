import { useState } from 'react';
import './SectionCard.scss';

/** Collapsible card. `handle` is an optional drag handle rendered in the header. */
export default function SectionCard({
  title,
  children,
  handle = null,
  innerRef,
  style,
  isDragging = false,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      ref={innerRef}
      style={style}
      className={`section-card${isDragging ? ' section-card--dragging' : ''}`}
    >
      <header className="section-card__header">
        {handle}
        <h2 className="section-card__title">{title}</h2>
        <button
          type="button"
          className="cv-btn cv-btn--icon"
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${title}`}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? '▾' : '▸'}
        </button>
      </header>
      {open && <div className="section-card__body">{children}</div>}
    </section>
  );
}
