import Icon from "../../Icon/Icon";

const MAX_SKILLS = 10;

function ScoreBadge({ score }) {
  if (score === null) return <span className="rp-score none" title="Add skills to your CV to rank jobs">–</span>;
  const level = score >= 70 ? "high" : score >= 40 ? "mid" : "low";
  return (
    <span className={`rp-score ${level}`} title="Match with the skills in your CV">
      <b>{score}</b>
      <small>score</small>
    </span>
  );
}

export default function JobCard({ job }) {
  const shown = job.matched.slice(0, MAX_SKILLS);
  return (
    <article className="rp-job">
      <ScoreBadge score={job.score} />
      <div className="rp-body">
        <h4>
          {job.link ? <a href={job.link} target="_blank" rel="noreferrer">{job.title}</a> : job.title}
        </h4>
        <p className="rp-meta">
          {job.company && <span><Icon name="building" />{job.company}</span>}
          {job.location && <span><Icon name="pin" />{job.location}</span>}
          {job.postedAt && <span><Icon name="calendar" />{job.postedAt}</span>}
        </p>
        <div className="rp-tags">
          <span className={job.workType === "Remote" ? "chip ok" : "chip"}>{job.workType}</span>
          {job.visa.tier === "sponsorship" && <span className="chip ok" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.visa.tier === "relocation" && <span className="chip ok" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.visa.tier === "blocked" && <span className="chip warn" title={job.visa.evidence}>{job.visa.label}</span>}
          {job.seniority && <span className="chip">{job.seniority}</span>}
          {job.employmentType && <span className="chip">{job.employmentType}</span>}
          {job.years > 0 && <span className="chip" title="Experience the posting asks for">{job.years}+ yrs experience</span>}
        </div>
        {shown.length > 0 && (
          <ul className="chips rp-skills" aria-label="Skills from your CV found in this posting">
            {shown.map((k) => <li key={k} className="chip skill">{k}</li>)}
            {job.matched.length > MAX_SKILLS && <li className="chip">+{job.matched.length - MAX_SKILLS}</li>}
          </ul>
        )}
        {job.snippet && <p className="rp-snippet">{job.snippet}{job.snippet.length >= 240 ? "..." : ""}</p>}
      </div>
    </article>
  );
}