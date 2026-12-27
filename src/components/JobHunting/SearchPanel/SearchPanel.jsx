import { useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import QuotaMeter from "../QuotaMeter/QuotaMeter";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { useCvStore } from "../../../hooks/useCvStore";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { getProvider } from "../../../services/providers";
import { planStats } from "../../../services/jobSourceService";
import { effectiveTitles } from "../../../utils/cvPositions";
import { earliestReset } from "../../../utils/quotaReset";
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
  const sourcesInfo = useProviderStore((s) => s.sources[s.selectedId]);
  const steps = useProviderStore((s) => s.steps);
  const search = useSearchStore();
  const { refreshQuota, refreshSources } = useProviderStore.getState();

  const provider = getProvider(selectedId);
  const providerLabel = provider.label;
  const hasQuota = Boolean(provider.getQuota);
  const hasSources = Boolean(provider.getSources);
  const filled = account.tokens.filter((t) => t.value.trim());
  const firstToken = filled[0]?.value.trim() || "";
  const checking =
    (hasQuota && filled.some((t) => quota[t.id]?.state === "loading")) ||
    (hasSources && sourcesInfo?.state === "loading");
  const totalQuota = useMemo(() => summarizeQuota(filled, quota), [filled, quota]);

  // Read quota or live sources when the panel opens, provider changes, or endpoint/key is configured.
  useEffect(() => {
    if (hasQuota) refreshQuota(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, hasQuota]);

  useEffect(() => {
    if (hasSources && account.apiUrl?.trim() && firstToken) refreshSources(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, hasSources, account.apiUrl, firstToken]);

  const titles = useMemo(() => effectiveTitles(search, cv), [search.customTitles, search.cvOff, cv]); // eslint-disable-line react-hooks/exhaustive-deps
  const targets = useMemo(() => resolveTargets(search), [search.regions, search.regionCountries, search.extraCountries]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(
    () => planStats(selectedId, { titles, targets, mode: search.mode, visa: false }),
    [selectedId, titles, targets, search.mode],
  );

  const blocker = provider.hasCustomEndpoint && !account.apiUrl?.trim()
    ? `Add your ${providerLabel} API URL`
    : !filled.length
      ? `Add a ${providerLabel} token`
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
      subtitle={`${providerLabel} · ${filled.length} token${filled.length === 1 ? "" : "s"}`}
    >
      <div className="sp-token">
        <div className="sp-token-head">
          <div className="sp-token-title">
            <span className="sp-provider-pill">{providerLabel}</span>
            {provider.beta && <span className="sp-beta-pill">Beta</span>}
            <span className="sp-token-count">
              {filled.length ? `${filled.length} token${filled.length === 1 ? "" : "s"}` : "No token"}
            </span>
          </div>
          <div className="sp-token-acts">
            {(hasQuota || hasSources) && (
              <button
                type="button"
                className={`sp-icon-btn${checking ? " spinning" : ""}`}
                disabled={!filled.length || (hasSources && !account.apiUrl?.trim()) || checking}
                onClick={() => (hasQuota ? refreshQuota(selectedId) : refreshSources(selectedId))}
                aria-label={hasQuota ? "Refresh quota" : "Refresh sources"}
                title={hasQuota ? "Refresh quota" : "Refresh sources"}
              >
                <Icon name="reset" />
              </button>
            )}
            {outlet?.openMenu && (
              <button
                type="button"
                className="sp-icon-btn"
                onClick={outlet.openMenu}
                aria-label="Edit provider tokens"
                title="Edit tokens"
              >
                <Icon name="pencil" />
              </button>
            )}
          </div>
        </div>
        {hasQuota ? (
          filled.length ? (
            <QuotaMeter q={totalQuota} />
          ) : (
            <p className="note sp-no-token">Add a token using the edit button to check quota and search.</p>
          )
        ) : account.apiUrl?.trim() && filled.length ? (
          <div className="sp-agent-status">
            <span className={`sp-agent-ready${sourcesInfo?.state === "error" ? " err" : ""}`}>
              <span className="sp-agent-dot" aria-hidden="true" />
              {sourcesInfo?.state === "error" ? "Agent unreachable" : "Agent ready"}
            </span>
            <span className="sp-agent-sources">
              {sourcesInfo?.state === "loading" && !sourcesInfo.items?.length
                ? "Checking sources..."
                : sourcesInfo?.state === "ok" && sourcesInfo.items?.length
                  ? sourcesInfo.items.join(" · ")
                  : sourcesInfo?.state === "ok"
                    ? "No sources enabled"
                    : "Sources unavailable"}
            </span>
          </div>
        ) : (
          <p className="note sp-no-token">Configure your RoleRadar URL and key using the edit button.</p>
        )}
      </div>

      <div className="sp-section">
        <div className="sp-section-head">
          <span className="sp-label">Posted within</span>
          <label
            className="sp-only-new"
            title="Skip searches covered recently so you don't spend tokens re-fetching old jobs"
          >
            <input
              type="checkbox"
              checked={search.onlyNew}
              onChange={(e) => search.setOnlyNew(e.target.checked)}
            />
            <span className="sp-switch" aria-hidden="true" />
            <span>New jobs only</span>
          </label>
        </div>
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

      {provider.hasCustomEndpoint && (
        <div className="sp-limit-row">
          <span className="sp-label">Jobs per query</span>
          <div className="sp-limit-controls" role="radiogroup" aria-label="Jobs per query">
            {[250, 500, 750, 1000].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={Number(search.limitPerQuery) === n}
                className={Number(search.limitPerQuery) === n ? "sp-limit-chip on" : "sp-limit-chip"}
                onClick={() => search.setLimitPerQuery(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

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

      {search.stopped && !search.running && <p className="note sp-summary">Search stopped. Jobs that had already arrived are kept.</p>}
      {blocker && !search.running && <p className="note sp-summary">{blocker}.</p>}
      {!blocker && stats && !search.running && (
        <p className="note sp-summary">
          {titles.length} title{titles.length === 1 ? "" : "s"} · {countryCount(targets)} countr{countryCount(targets) === 1 ? "y" : "ies"} · {stats.urls} search{stats.urls === 1 ? "" : "es"} in {stats.runs} run{stats.runs === 1 ? "" : "s"}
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
