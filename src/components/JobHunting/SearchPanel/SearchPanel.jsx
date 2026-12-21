import { useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import Toggle from "../../Toggle/Toggle";
import QuotaMeter from "../QuotaMeter/QuotaMeter";
import SearchCost from "../SearchCost/SearchCost";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { useCvStore } from "../../../hooks/useCvStore";
import { useCostStore } from "../../../hooks/useCostStore";
import { useJobsStore } from "../../../hooks/useJobsStore";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { getProvider } from "../../../services/providers";
import { buildPlanGroups, planStats } from "../../../services/jobSourceService";
import { effectiveTitles } from "../../../utils/cvPositions";
import { earliestReset } from "../../../utils/quotaReset";
import { estimateSearch } from "../../../utils/searchCost";
import { countryCount, resolveTargets } from "../../../utils/searchPlan";
import "./SearchPanel.scss";

const NO_QUOTA = {};

function summarizeQuota(filled, quota) {
  if (!filled.length) return null;
  const entries = filled.map((t) => quota[t.id]).filter(Boolean);
  const okItems = entries.filter((q) => q.state === "ok");
  const loading = entries.some((q) => q.state === "loading");

  if (okItems.length > 0) {
    const leftUsd = okItems.reduce((sum, q) => sum + (q.leftUsd || 0), 0);
    const limitUsd = okItems.reduce((sum, q) => sum + (q.limitUsd || 0), 0);
    const approxResults = okItems.reduce((sum, q) => sum + (q.approxResults || 0), 0);
    const tokenQuotaMap = Object.fromEntries(filled.map((t) => [t.id, quota[t.id]]));
    return {
      state: "ok",
      leftUsd,
      limitUsd,
      approxResults,
      resetsAt: leftUsd <= 0 ? earliestReset(tokenQuotaMap) : "",
    };
  }

  if (loading) return { state: "loading" };
  return entries.find((q) => q.state === "error") || null;
}

export default function SearchPanel() {
  const outlet = useOutletContext();
  const cv = useCvStore((s) => s.cv);
  const selectedId = useProviderStore((s) => s.selectedId);
  const account = useProviderStore((s) => s.accounts[s.selectedId]);
  const quota = useProviderStore((s) => s.quota[s.selectedId]) || NO_QUOTA;
  const steps = useProviderStore((s) => s.steps);
  const search = useSearchStore();
  const coverage = useJobsStore((s) => s.coverage);
  const samples = useCostStore((s) => s.samples);
  const { refreshQuota } = useProviderStore.getState();

  const provider = getProvider(selectedId);
  const filled = account.tokens.filter((t) => t.value.trim());
  const checking = filled.some((t) => quota[t.id]?.state === "loading");
  const totalQuota = useMemo(() => summarizeQuota(filled, quota), [filled, quota]);

  // Read the quota when the panel opens or the provider changes (not on every keystroke in the token box).
  useEffect(() => {
    refreshQuota(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const titles = useMemo(() => effectiveTitles(search, cv), [search.customTitles, search.cvOff, cv]); // eslint-disable-line react-hooks/exhaustive-deps
  const targets = useMemo(() => resolveTargets(search), [search.regions, search.regionCountries, search.extraCountries]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(
    () => planStats(selectedId, { titles, targets, mode: search.mode, visa: search.visa }),
    [selectedId, titles, targets, search.mode, search.visa],
  );

  // What the search would cost with these filters. It follows the same plan the search will, skipped parts included.
  const estimate = useMemo(() => {
    try {
      const groups = buildPlanGroups(selectedId, { titles, targets, mode: search.mode, visa: search.visa });
      return estimateSearch({ groups, coverage: search.onlyNew ? coverage : {}, windowKey: search.windowKey, samples });
    } catch {
      return null; // nothing to search yet
    }
  }, [selectedId, titles, targets, search.mode, search.visa, search.onlyNew, search.windowKey, coverage, samples]);

  const blocker = !filled.length
    ? `Add a ${provider.label} token`
    : !titles.length
      ? "Add at least one job title"
      : !targets.length
        ? "Pick a continent or a country"
        : "";

  return (
    <Card
      icon="search"
      tour="search"
      title="Search jobs"
      defaultOpen
      subtitle={`${provider.label} · ${filled.length} token${filled.length === 1 ? "" : "s"}`}
    >
      <div className="field">
        {filled.length ? (
          <div className="sp-token">
            <span>Quota available ( {provider.label} )</span>
            <QuotaMeter q={totalQuota} />
          </div>
        ) : (
          <p className="note">No token yet. Add one in Manage tokens.</p>
        )}
        <div className="sp-actions">
          <button type="button" className="btn soft sm" disabled={!filled.length || checking} onClick={() => refreshQuota(selectedId)}>
            <Icon name="bolt" />{checking ? "Checking..." : "Refresh quota"}
          </button>
          {outlet?.openMenu && (
            <button type="button" className="btn soft sm" onClick={outlet.openMenu}>
              <Icon name="lock" />Manage tokens
            </button>
          )}
        </div>
      </div>

      <div className="toggles">
        <Toggle
          label="Only fetch new jobs"
          hint="Skip what earlier searches already covered, to save tokens"
          checked={search.onlyNew}
          onChange={search.setOnlyNew}
        />
      </div>

      <div className="field">
        <span>Posted within</span>
        <div className="sp-windows" role="radiogroup" aria-label="Posted within">
          {Object.entries(WINDOW_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={search.windowKey === key}
              className={search.windowKey === key ? "sp-window on" : "sp-window"}
              onClick={() => search.setWindow(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filled.length > 0 && !blocker && !search.running && <SearchCost estimate={estimate} quota={totalQuota} last={search.lastRun} />}

      <div className="sp-run">
        <button type="button" data-tour="search-btn" className={`btn primary sm sp-go${search.running ? " busy" : ""}`} disabled={search.running || !!blocker} onClick={search.run}>
          <Icon name={search.running ? "bolt" : "search"} />
          {search.running ? "Searching..." : "Search jobs"}
        </button>
        <button type="button" className="btn soft sm sp-stop" disabled={!search.running || search.stopping} onClick={search.stop}>
          <Icon name="x" />
          {search.stopping ? "Stopping..." : "Stop"}
        </button>
      </div>

      {search.stopped && !search.running && <p className="note">Search stopped. Jobs that had already arrived are kept.</p>}
      {blocker && !search.running && <p className="note">{blocker}.</p>}
      {!blocker && stats && !search.running && (
        <p className="note">
          {titles.length} title{titles.length === 1 ? "" : "s"} in {countryCount(targets)} countr{countryCount(targets) === 1 ? "y" : "ies"}: {stats.urls} search{stats.urls === 1 ? "" : "es"} in {stats.runs} run{stats.runs === 1 ? "" : "s"}, with no result cap.
        </p>
      )}

      {search.running && steps.length > 0 && (
        <ul className="sp-steps" aria-live="polite">
          {steps.map((s) => (
            <li key={s.name} className={s.done ? "done" : ""}>
              <span>{s.name.replace(/_/g, " ")}</span>
              <span>{s.done ? `${s.itemsCount ?? 0} jobs` : [String(s.status || "").toLowerCase(), s.itemsCount ? `${s.itemsCount} jobs` : ""].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      )}
      {search.error && <p className="note warn-text">{search.error}</p>}
    </Card>
  );
}
