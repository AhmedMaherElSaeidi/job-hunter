import { useMemo, useState } from "react";
import Card from "../../Card/Card";
import Icon from "../../Icon/Icon";
import { useCvStore } from "../../../hooks/useCvStore";
import { useJobsStore } from "../../../hooks/useJobsStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { buildCvSections, extractCvSkills } from "../../../utils/cvSections";
import { rankJobs } from "../../../utils/jobScoring";
import JobCard from "./JobCard";
import "./ResultsPanel.scss";

const PAGE = 40; // jobs drawn at a time; every job is still kept and searchable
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

  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [visaOnly, setVisaOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [confirmClear, setConfirmClear] = useState(false);

  const skills = useMemo(() => (cv ? Object.keys(extractCvSkills(buildCvSections(cv))) : []), [cv]);
  const jobs = useMemo(() => rankJobs(raw, { skills, titles }), [raw, skills, titles]);
  const hasVisa = useMemo(() => jobs.some((j) => j.visa.tier === "sponsorship" || j.visa.tier === "relocation"), [jobs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (type !== "all" && j.workType !== type) return false;
      if (visaOnly && j.visa.tier !== "sponsorship" && j.visa.tier !== "relocation") return false;
      return !q || `${j.title} ${j.company} ${j.location} ${j.matched.join(" ")}`.toLowerCase().includes(q);
    });
  }, [jobs, query, type, visaOnly]);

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
    setShown(PAGE);
  };

  const clearAction = jobs.length > 0 && !running && (
    confirmClear ? (
      <div className="row">
        <button type="button" className="btn soft" onClick={clearAll}><Icon name="trash" />Clear all</button>
        <button type="button" className="btn soft" onClick={() => setConfirmClear(false)}>Keep</button>
      </div>
    ) : (
      <button type="button" className="btn soft" onClick={() => setConfirmClear(true)}><Icon name="trash" />Clear</button>
    )
  );

  return (
    <Card className="rp" icon="list" title="Results" subtitle={subtitle} action={clearAction || undefined}>
      {running && (
        <div className="rp-progress" role="progressbar" aria-label="Searching for jobs" aria-busy="true">
          <span />
        </div>
      )}

      {jobs.length > 0 && (
        <div className="rp-tools">
          <span className="input-wrap lead">
            <Icon name="search" className="lead" />
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="Filter by title, company, place or skill" aria-label="Filter results" />
          </span>
          <div className="row">
            <div className="seg soft" role="radiogroup" aria-label="Work type">
              {TYPES.map(([value, label]) => (
                <button key={value} type="button" role="radio" aria-checked={type === value} className={type === value ? "on" : ""} onClick={() => { setType(value); setShown(PAGE); }}>
                  {label}
                </button>
              ))}
            </div>
            {hasVisa && (
              <label className="check">
                <input type="checkbox" checked={visaOnly} onChange={(e) => { setVisaOnly(e.target.checked); setShown(PAGE); }} />
                <span>Visa / relocation only</span>
              </label>
            )}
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
        </p>
      )}

      {visible.length > 0 && (
        <div className="rp-list">
          {visible.slice(0, shown).map((j) => <JobCard key={j.id} job={j} />)}
          {visible.length > shown && (
            <button type="button" className="btn soft rp-more" onClick={() => setShown(shown + PAGE)}>
              Show more ({visible.length - shown} left)
            </button>
          )}
        </div>
      )}
      {jobs.length > 0 && visible.length === 0 && <p className="rp-empty">Nothing matches your filter.</p>}
    </Card>
  );
}