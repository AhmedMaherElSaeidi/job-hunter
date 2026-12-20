import { useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import Toggle from "../../Toggle/Toggle";
import { WINDOW_LABELS } from "../../../constants/providerConstants";
import { useCvStore } from "../../../hooks/useCvStore";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { PROVIDER_LIST, getProvider } from "../../../services/providers";
import { planStats } from "../../../services/jobSourceService";
import { effectiveTitles } from "../../../utils/cvPositions";
import { resetText } from "../../../utils/quotaFormat";
import { countryCount, resolveTargets } from "../../../utils/searchPlan";
import "./SearchPanel.scss";

const NO_QUOTA = {};
const money = (n) => `$${n.toFixed(2)}`;
const mask = (token) => (token.length > 8 ? `${token.slice(0, 4)}••••${token.slice(-4)}` : "••••");

function QuotaMeter({ q }) {
  if (!q) return <p className="note sp-quota-note">Quota not checked yet.</p>;
  if (q.state === "loading") return <p className="note sp-quota-note">Checking quota...</p>;
  if (q.state === "error") return <p className="note warn-text sp-quota-note">{q.text}</p>;
  const pct = q.limitUsd > 0 ? Math.min(100, Math.round((q.leftUsd / q.limitUsd) * 100)) : 0;
  const level = q.leftUsd <= 0 ? "out" : pct < 15 ? "low" : "ok";
  const reset = resetText(q.resetsAt);
  return (
    <div className={`sp-quota ${level}`}>
      <div className="sp-quota-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
      <p>
        <b>{q.leftUsd <= 0 ? "No quota left" : `${money(q.leftUsd)} left`}</b> of {money(q.limitUsd)}
        {q.leftUsd > 0 && <> · about {q.approxResults.toLocaleString()} results</>}
      </p>
      {reset && <p className="sp-reset"><Icon name="calendar" />{reset}</p>}
    </div>
  );
}

export default function SearchPanel() {
  const outlet = useOutletContext();
  const cv = useCvStore((s) => s.cv);
  const selectedId = useProviderStore((s) => s.selectedId);
  const account = useProviderStore((s) => s.accounts[s.selectedId]);
  const quota = useProviderStore((s) => s.quota[s.selectedId]) || NO_QUOTA;
  const names = useProviderStore((s) => s.names[s.selectedId]) || NO_QUOTA; // "@username" per token, once known
  const steps = useProviderStore((s) => s.steps);
  const search = useSearchStore();
  const { select, setAutoSwitch, refreshQuota } = useProviderStore.getState();

  const provider = getProvider(selectedId);
  const filled = account.tokens.filter((t) => t.value.trim());
  const checking = filled.some((t) => quota[t.id]?.state === "loading");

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

  const blocker = !filled.length
    ? `Add a ${provider.label} token`
    : !titles.length
      ? "Add at least one job title"
      : !targets.length
        ? "Pick a continent or a country"
        : "";

  return (
    <Card icon="search" tour="search" title="Search jobs" collapsible subtitle={`${provider.label} · ${filled.length} token${filled.length === 1 ? "" : "s"}`}>
      {PROVIDER_LIST.length > 0 && (
        <div className="field">
          <label htmlFor="sp-provider">Provider</label>
          <span className="input-wrap">
            <select id="sp-provider" value={selectedId} onChange={(e) => select(e.target.value)} disabled={search.running}>
              {PROVIDER_LIST.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <Icon name="chevron" className="trail" />
          </span>
        </div>
      )}

      <div className="field">
        <span>Tokens and quota available</span>
        {filled.length ? (
          <ul className="sp-tokens">
            {filled.map((t, i) => (
              <li key={t.id} className="sp-token">
                <div className="sp-token-head">
                  <span className="sp-token-name">{names[t.id] || `Token ${i + 1}`}{i === 0 && " (primary)"}</span>
                  <code>{mask(t.value.trim())}</code>
                </div>
                <QuotaMeter q={quota[t.id]} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="note">No token yet. Add one in the profile menu.</p>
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
          label="Switch tokens automatically"
          hint="Use the next token when quota runs out"
          checked={account.autoSwitch}
          onChange={(v) => setAutoSwitch(selectedId, v)}
        />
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