import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { WORK_MODE_OPTIONS } from "../../../constants/searchConstants";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { countryCount, resolveTargets } from "../../../utils/searchPlan";
import "./SearchHistoryCard.scss";

const MODE_LABEL = Object.fromEntries(WORK_MODE_OPTIONS.map((o) => [o.value, o.label]));

function formatWhen(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatTitles(titles = []) {
  if (!titles.length) return { main: "Any title", more: 0 };
  if (titles.length <= 2) return { main: titles.join(", "), more: 0 };
  return { main: `${titles[0]}, ${titles[1]}`, more: titles.length - 2 };
}

export default function SearchHistoryCard() {
  const history = useSearchStore((s) => s.history);
  const running = useSearchStore((s) => s.running);
  const { applyHistory, removeHistory, clearHistory } = useSearchStore.getState();

  const subtitle = history.length
    ? `${history.length} saved combination${history.length === 1 ? "" : "s"}`
    : "No saved searches yet";

  const clearAction = history.length > 0 && (
    <button
      type="button"
      className="sh-clear-btn"
      disabled={running}
      onClick={clearHistory}
      title="Clear search history"
    >
      Clear
    </button>
  );

  return (
    <Card
      icon="reset"
      tour="history"
      title="Recent searches"
      subtitle={subtitle}
      action={clearAction}
      collapsible
      defaultOpen
      className="sh-card"
    >
      {!history.length ? (
        <p className="note sh-empty">
          Run a search and your combination will be saved here for one-click reuse.
        </p>
      ) : (
        <ul className="sh-list">
          {history.map((entry, idx) => {
            const { main, more } = formatTitles(entry.titles);
            const countries = countryCount(resolveTargets(entry));
            const placeText = countries ? `${countries} countr${countries === 1 ? "y" : "ies"}` : "No locations";
            const win = WINDOW_LABELS[entry.windowKey] || entry.windowKey;
            const mode = MODE_LABEL[entry.mode] || entry.mode;
            const meta = [placeText, win, mode, formatWhen(entry.at)].filter(Boolean).join(" · ");

            return (
              <li key={entry.id} className={idx === 0 ? "sh-item latest" : "sh-item"}>
                <button
                  type="button"
                  className="sh-apply"
                  disabled={running}
                  onClick={() => applyHistory(entry)}
                  title="Load this search combination into Search preferences"
                >
                  <div className="sh-main">
                    <div className="sh-title-row">
                      {idx === 0 && <span className="sh-dot" aria-label="Latest search" title="Last search" />}
                      <span className="sh-title-text">{main}</span>
                      {more > 0 && <span className="sh-more">+{more}</span>}
                    </div>
                    <span className="sh-meta">{meta}</span>
                  </div>
                  <span className="sh-go" aria-hidden="true">
                    <Icon name="chevronRight" />
                  </span>
                </button>
                <button
                  type="button"
                  className="sh-del"
                  disabled={running}
                  onClick={() => removeHistory(entry.id)}
                  aria-label="Remove saved search"
                  title="Remove"
                >
                  <Icon name="x" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
