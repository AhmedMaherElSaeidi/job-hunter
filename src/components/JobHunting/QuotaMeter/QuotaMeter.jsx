import Icon from "../../Icon/Icon";
import { resetText } from "../../../utils/quotaFormat";
import "./QuotaMeter.scss";

const money = (n) => `$${n.toFixed(2)}`;

/**
 * Displays a quota progress bar, remaining USD / approx results, and reset date.
 * Reused for per-token quota in ProviderSettings and aggregated provider quota in SearchPanel.
 */
export default function QuotaMeter({ q }) {
  if (!q) return <p className="note sp-quota-note">Quota not checked yet.</p>;
  if (q.state === "loading") return <p className="note sp-quota-note">Checking quota...</p>;
  if (q.state === "error") return <p className="note warn-text sp-quota-note">{q.text}</p>;

  const pct = q.limitUsd > 0 ? Math.min(100, Math.round((q.leftUsd / q.limitUsd) * 100)) : 0;
  const level = q.leftUsd <= 0 ? "out" : pct < 15 ? "low" : "ok";
  const reset = resetText(q.resetsAt);

  return (
    <div className={`sp-quota ${level}`}>
      <div className="sp-quota-head">
        <span className="sp-quota-val">
          <b>{q.leftUsd <= 0 ? "No quota left" : `${money(q.leftUsd)} left`}</b>
          <span className="sp-quota-total"> / {money(q.limitUsd)}</span>
        </span>
        {q.leftUsd > 0 && (
          <span className="sp-quota-est">~{q.approxResults.toLocaleString()} results</span>
        )}
      </div>
      <div className="sp-quota-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      {reset && (
        <p className="sp-reset">
          <Icon name="calendar" />
          <span>{reset}</span>
        </p>
      )}
    </div>
  );
}
