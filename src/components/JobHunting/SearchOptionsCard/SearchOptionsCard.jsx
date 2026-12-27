import Card from "../../Card/Card";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { WORK_MODE_OPTIONS } from "../../../constants/searchConstants";
import { useSearchStore } from "../../../hooks/useSearchStore";
import "./SearchOptionsCard.scss";

export default function SearchOptionsCard({ embedded = false }) {
  const windowKey = useSearchStore((s) => s.windowKey);
  const onlyNew = useSearchStore((s) => s.onlyNew);
  const mode = useSearchStore((s) => s.mode);
  const { setWindow, setOnlyNew, setMode } = useSearchStore.getState();

  const content = (
    <>
      <div className="so-block">
        <div className="so-head">
          <span className="so-label">Posted within</span>
          <label
            className="so-only-new"
            title="Skip searches covered recently so you don't spend tokens re-fetching old jobs"
          >
            <input
              type="checkbox"
              checked={onlyNew}
              onChange={(e) => setOnlyNew(e.target.checked)}
            />
            <span className="so-switch" aria-hidden="true" />
            <span>New jobs only</span>
          </label>
        </div>
        <div className="so-windows" role="radiogroup" aria-label="Posted within">
          {Object.entries(WINDOW_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={windowKey === key}
              className={windowKey === key ? "so-window on" : "so-window"}
              onClick={() => setWindow(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="so-block">
        <span className="so-label">Work type</span>
        <div className="so-windows so-modes" role="radiogroup" aria-label="Work type">
          {WORK_MODE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={mode === o.value}
              className={mode === o.value ? "so-window on" : "so-window"}
              onClick={() => setMode(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  if (embedded) {
    return <section className="sc-section" data-tour="options">{content}</section>;
  }

  return (
    <Card icon="sliders" tour="options" title="Search options" collapsible>
      {content}
    </Card>
  );
}
