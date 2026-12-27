import Icon from "../Icon/Icon";
import { useToastStore } from "../../hooks/useToastStore";
import "./Toaster.scss";

const TONE_ICON = {
  info: "info",
  warn: "info",
  ok: "check",
};

/** Global floating toast stack for non-blocking feedback messages. */
export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (!toasts.length) return null;

  return (
    <div className="toaster" role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone || "info"}`} role="status">
          <span className="toast-icon" aria-hidden="true">
            <Icon name={TONE_ICON[t.tone] || "info"} />
          </span>
          <div className="toast-body">
            {t.title && <strong className="toast-title">{t.title}</strong>}
            <p className="toast-msg">{t.message}</p>
          </div>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => dismiss(t.id)}
          >
            <Icon name="x" />
          </button>
        </div>
      ))}
    </div>
  );
}
