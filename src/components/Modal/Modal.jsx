import { useEffect, useId, useRef } from "react";
import Icon from "../Icon/Icon";
import "./Modal.scss";

/**
 * A dialog over the page, built on the native <dialog> (focus stays inside, Esc closes it).
 * The close button, Esc and a click outside all call onClose. `icon`, `subtitle` and `footer` are optional.
 */
export default function Modal({ open, onClose, title, subtitle, icon, children, footer, className = "" }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="modal-box">
          <header className="modal-head">
            {icon && <span className="tile"><Icon name={icon} /></span>}
            <div className="grow">
              <h3 id={titleId}>{title}</h3>
              {subtitle && <p className="note" role="status">{subtitle}</p>}
            </div>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
          </header>
          <div className="modal-body">{children}</div>
          {footer && <footer className="modal-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
