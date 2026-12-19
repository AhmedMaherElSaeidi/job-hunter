import { useMemo, useRef, useState } from "react";
import Card from "../../Card/Card";
import Modal from "../../Modal/Modal";
import Icon from "../../Icon/Icon";
import { useCvStore } from "../../../hooks/useCvStore";
import { useJobsStore } from "../../../hooks/useJobsStore";
import { useProviderStore } from "../../../hooks/useProviderStore";
import { useResultsView } from "../../../hooks/useResultsView";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { PAGE_SIZES, SORTS } from "../../../constants/resultsConstants";
import { buildCvSections, extractCvSkills } from "../../../utils/cvSections";
import { rankJobs } from "../../../utils/jobScoring";
import { describeReset, earliestReset } from "../../../utils/quotaReset";
import JobCard from "./JobCard";
import Pagination from "./Pagination";
import ResultsFilters from "./ResultsFilters";
import "./ResultsPanel.scss";

const TYPES = [
  ["all", "All"],
  ["Remote", "Remote"],
  ["On-site / hybrid", "On-site / hybrid"],
];

export default function ResultsPanel() {
  const cv = useCvStore((s) => s.cv);
  const raw = useJobsStore((s) => s.raw);
  const titles = useJobsStore((s) => s.titles);
  const lastRun = useSearchStore((s) => s.lastRun);
  const running = useSearchStore((s) => s.running);
  const tokenQuota = useProviderStore((s) => s.quota[s.selectedId]);

  const [confirmClear, setConfirmClear] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const listRef = useRef(null);

  const skills = useMemo(() => (cv ? Object.keys(extractCvSkills(buildCvSections(cv))) : []), [cv]);
  const jobs = useMemo(() => rankJobs(raw, { skills, titles }), [raw, skills, titles]);
  const hasVisa = useMemo(() => jobs.some((j) => j.visa.tier === "sponsorship" || j.visa.tier === "relocation"), [jobs]);

  const resetNote = describeReset(earliestReset(tokenQuota), { soonest: true }); // when the first empty token gets its quota back

  const view = useResultsView(jobs);
  const { filters, setFilter, filtered, pageJobs, info } = view;

  const goToPage = (n) => {
    view.setPage(n);
    listRef.current?.scrollIntoView({ block: "start" });
  };

  const subtitle = jobs.length
    ? [
        `${jobs.length} job${jobs.length === 1 ? "" : "s"}`,
        lastRun?.used?.length && lastRun.used.join(", "),
        typeof lastRun?.costUsd === "number" && `$${lastRun.costUsd.toFixed(3)} last search`,
      ].filter(Boolean).join(" · ")
    : "Ranked by the skills in your CV";

  const clearAll = () => {
    useJobsStore.getState().clear();
    useSearchStore.setState({ lastRun: null });
    setConfirmClear(false);
    view.resetFilters();
  };

  const actions = jobs.length > 0 && (
    <div className="row">
      <button type="button" className="btn soft" onClick={() => setMenuOpen(true)}>
        <Icon name="sliders" />Filters{view.activeCount > 0 && <span className="rp-count">{view.activeCount}</span>}
      </button>
      {!running && (confirmClear ? (
        <>
          <button type="button" className="btn soft" onClick={clearAll}><Icon name="trash" />Clear all</button>
          <button type="button" className="btn soft" onClick={() => setConfirmClear(false)}>Keep</button>
        </>
      ) : (
        <button type="button" className="btn soft" onClick={() => setConfirmClear(true)}><Icon name="trash" />Clear</button>
      ))}
    </div>
  );

  return (
    <Card className="rp" icon="list" title="Results" subtitle={subtitle} action={actions || undefined}>
      {running && (
        <div className="rp-progress" role="progressbar" aria-label="Searching for jobs" aria-busy="true">
          <span />
        </div>
      )}

      {jobs.length > 0 && (
        <div className="rp-tools">
          <span className="input-wrap lead">
            <Icon name="search" className="lead" />
            <input type="search" value={filters.query} onChange={(e) => setFilter("query", e.target.value)} placeholder="Filter by title, company, place or skill" aria-label="Filter results" />
          </span>
          <div className="row">
            <div className="seg soft" role="radiogroup" aria-label="Work type">
              {TYPES.map(([value, label]) => (
                <button key={value} type="button" role="radio" aria-checked={filters.workType === value} className={filters.workType === value ? "on" : ""} onClick={() => setFilter("workType", value)}>
                  {label}
                </button>
              ))}
            </div>
            {hasVisa && (
              <label className="check">
                <input type="checkbox" checked={filters.visaOnly} onChange={(e) => setFilter("visaOnly", e.target.checked)} />
                <span>Visa / relocation only</span>
              </label>
            )}
            <span className="input-wrap rp-select">
              <select aria-label="Sort by" value={view.sort} onChange={(e) => view.setSort(e.target.value)}>
                {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Icon name="chevron" className="trail" />
            </span>
          </div>
          {skills.length === 0 && <p className="note info"><Icon name="info" />Your CV has no skills yet, so jobs are not scored. Add a Skills section in the CV tab.</p>}
        </div>
      )}

      {running && jobs.length === 0 && <p className="rp-empty">Searching... jobs appear here as they arrive.</p>}

      {!running && jobs.length === 0 && !lastRun && (
        <p className="rp-empty">
          Pick your titles and places, then press Search. Jobs are listed here, best match with your CV skills first.
        </p>
      )}

      {!running && jobs.length === 0 && lastRun && !lastRun.upToDate && <p className="rp-empty">No jobs matched these filters. Try a longer time window or more places.</p>}

      {!running && lastRun && (lastRun.upToDate || lastRun.skippedUrls > 0 || lastRun.narrowedUrls > 0) && (
        <p className="note info">
          <Icon name="info" />
          {lastRun.upToDate
            ? "Everything you asked for was searched recently, so nothing was fetched and no tokens were used."
            : `Saved tokens: ${[
                lastRun.skippedUrls > 0 && `${lastRun.skippedUrls} search${lastRun.skippedUrls === 1 ? "" : "es"} skipped as already covered`,
                lastRun.narrowedUrls > 0 && `${lastRun.narrowedUrls} limited to postings newer than your last search`,
              ].filter(Boolean).join(", ")}.`}
        </p>
      )}

      {lastRun?.failed?.length > 0 && !running && (
        <p className="note warn-text">
          {lastRun.failed.length} run{lastRun.failed.length === 1 ? "" : "s"} could not finish because every token is out of quota ({lastRun.failed.map((n) => n.replace(/_/g, " ")).join(", ")}). Add another token and search again.
          {resetNote && <> {resetNote}</>}
        </p>
      )}

      {filtered.length > 0 && (
        <>
          <div className="rp-list" ref={listRef}>
            {pageJobs.map((j) => <JobCard key={j.id} job={j} />)}
          </div>
          <div className="rp-foot">
            <p className="note" role="status">
              Showing {info.from} to {info.to} of {filtered.length}
              {filtered.length !== jobs.length && ` (filtered from ${jobs.length})`}
            </p>
            <div className="rp-foot-ctl">
              <span className="input-wrap rp-select">
                <select aria-label="Jobs per page" value={view.pageSize} onChange={(e) => view.setPageSize(e.target.value)}>
                  {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <Icon name="chevron" className="trail" />
              </span>
              <Pagination info={info} onPage={goToPage} />
            </div>
          </div>
        </>
      )}
      {jobs.length > 0 && filtered.length === 0 && (
        <p className="rp-empty">
          Nothing matches your filters.{" "}
          <button type="button" className="btn soft" onClick={view.resetFilters}>Reset filters</button>
        </p>
      )}

      <Modal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Filters"
        footer={
          <>
            <button type="button" className="btn soft" onClick={view.resetFilters} disabled={view.activeCount === 0}><Icon name="x" />Reset</button>
            <button type="button" className="btn primary" onClick={() => setMenuOpen(false)}>
              Show {filtered.length} job{filtered.length === 1 ? "" : "s"}
            </button>
          </>
        }
      >
        <ResultsFilters view={view} />
      </Modal>
    </Card>
  );
}