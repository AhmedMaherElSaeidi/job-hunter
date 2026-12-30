import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { REGIONS, WORK_MODE_OPTIONS } from "../../../constants/searchConstants";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { countryCount, resolveTargets } from "../../../utils/searchPlan";
import "./SearchHistoryCard.scss";

const REGION_LABEL = Object.fromEntries(REGIONS.map((r) => [r.id, r.label]));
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

function formatPlaces(entry) {
  const regionNames = (entry.regions || []).map((id) => REGION_LABEL[id] || id);
  const extra = entry.extraCountries || [];
  const totalCountries = countryCount(resolveTargets(entry));
  const names = [...regionNames, ...extra];
  if (!names.length) return "No locations";
  const head = names.slice(0, 2).join(", ");
  const more = names.length > 2 ? ` +${names.length - 2}` : "";
  return totalCountries ? `${head}${more} (${totalCountries})` : `${head}${more}`;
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
          Run a search and its titles, locations, and options will be saved here for one-click reuse.
        </p>
      ) : (
        <ul className="sh-list">
          {history.map((entry, idx) => {
            const titles = entry.titles || [];
            const visibleTitles = titles.slice(0, 4);
            const extraTitles = titles.length - visibleTitles.length;
            const win = WINDOW_LABELS[entry.windowKey] || entry.windowKey;
            const mode = MODE_LABEL[entry.mode] || entry.mode;
            const meta = [formatPlaces(entry), win, mode, entry.onlyNew ? "New only" : ""]
              .filter(Boolean)
              .join(" · ");

            return (
              <li key={entry.id} className={idx === 0 ? "sh-item latest" : "sh-item"}>
                <div className="sh-item-head">
                  <span className="sh-when">
                    {idx === 0 && <span className="sh-badge">Last</span>}
                    {formatWhen(entry.at)}
                  </span>
                  <div className="sh-acts">
                    <button
                      type="button"
                      className="btn soft sm sh-use"
                      disabled={running}
                      onClick={() => applyHistory(entry)}
                      title="Load this search combination into Search preferences"
                    >
                      Use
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
                  </div>
                </div>

                {visibleTitles.length > 0 && (
                  <div className="sh-titles">
                    {visibleTitles.map((t) => (
                      <span key={t} className="sh-title-chip">{t}</span>
                    ))}
                    {extraTitles > 0 && <span className="sh-title-more">+{extraTitles}</span>}
                  </div>
                )}

                <p className="sh-meta">{meta}</p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
