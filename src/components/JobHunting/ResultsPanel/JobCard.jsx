import { useState } from "react";
import Icon from "../../Icon/Icon";

const MAX_SKILLS = 10;

function ScoreBadge({ score, company, companyLogo }) {
  const [brokenSrc, setBrokenSrc] = useState("");

  if (score === null) {
    const showLogo = Boolean(companyLogo && brokenSrc !== companyLogo);
    return (
      <span
        className={`rp-score none${showLogo ? " has-logo" : ""}`}
        title="Add skills to your CV to rank jobs"
      >
        {showLogo ? (
          <img
            className="rp-company-logo"
            src={companyLogo}
            alt={company ? `${company} logo` : ""}
            loading="lazy"
            onError={() => setBrokenSrc(companyLogo)}
          />
        ) : (
          <Icon name="building" />
        )}
      </span>
    );
  }
  const level = score >= 70 ? "high" : score >= 40 ? "mid" : "low";
  return (
    <span className={`rp-score ${level}`} title="Match with the skills in your CV">
      <b>{score}%</b>
      <small>match</small>
    </span>
  );
}

export default function JobCard({ job, onOpen }) {
  const shown = job.matched.slice(0, MAX_SKILLS);
  const open = () => onOpen?.(job);
  const snippet = job.snippet ? `${job.snippet}${job.snippet.length >= 240 ? "..." : ""}` : "";

  return (
    <article
      className="rp-job clickable"
      role="button"
      tabIndex={0}
      aria-label={`Open details: ${job.title}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      <ScoreBadge score={job.score} company={job.company} companyLogo={job.companyLogo} />
      <div className="rp-body">
        <div className="rp-job-head">
          <h4>{job.title}</h4>
          <span className="rp-job-open" aria-hidden="true">
            <Icon name="chevronRight" />
          </span>
        </div>

        <p className="rp-meta">
          {job.company && (
            <span className="rp-company">
              <Icon name="building" />
              {job.company}
            </span>
          )}
          {job.location && (
            <span>
              <Icon name="pin" />
              {job.location}
            </span>
          )}
          {job.postedAt && (
            <span>
              <Icon name="calendar" />
              {job.postedAt}
            </span>
          )}
        </p>

        <div className="rp-tags">
          <span className={job.workType === "Remote" ? "chip ok" : "chip"}>{job.workType}</span>
          {job.visa.tier === "sponsorship" && <span className="chip ok" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.visa.tier === "relocation" && <span className="chip ok" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.visa.tier === "blocked" && <span className="chip warn" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.seniority && <span className="chip">{job.seniority}</span>}
          {job.employmentType && <span className="chip">{job.employmentType}</span>}
          {job.years > 0 && <span className="chip" title="Experience the posting asks for">{job.years}+ yrs</span>}
        </div>

        {shown.length > 0 && (
          <ul className="chips rp-skills" aria-label="Skills from your CV found in this posting">
            {shown.map((k) => <li key={k} className="chip skill">{k}</li>)}
            {job.matched.length > MAX_SKILLS && <li className="chip rp-more">+{job.matched.length - MAX_SKILLS}</li>}
          </ul>
        )}

        {snippet && <p className="rp-snippet">{snippet}</p>}
      </div>
    </article>
  );
}
