import { useState } from "react";
import Icon from "../../Icon/Icon";
import Modal from "../../Modal/Modal";
import { REGIONS } from "../../../constants/searchConstants";
import "./JobModal.scss";

const NONE = { matched: [], visa: { tier: "none" }, years: null };

const hostOf = (link) => {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const sourceName = (host) => (/linkedin\./.test(host) ? "LinkedIn" : host || "Unknown");
// The search target the job came from: a region id, "countries", or a plain group name.
const searchedIn = (group) => REGIONS.find((r) => r.id === group)?.label || (group === "countries" ? "Single countries" : String(group || "").replace(/_/g, " "));

function Row({ icon, label, children }) {
  if (!children && children !== 0) return null;
  return (
    <div className="jm-row">
      <dt><Icon name={icon} />{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Full details of one job: facts, matched skills, the posting text and where it came from. */
export default function JobModal({ job, onClose }) {
  const [copied, setCopied] = useState(false);
  const j = job || NONE;
  const host = hostOf(j.link);
  const source = sourceName(host);
  const level = j.score === null || j.score === undefined ? "none" : j.score >= 70 ? "high" : j.score >= 40 ? "mid" : "low";
  const description = (j.description || "").replace(/\n{3,}/g, "\n\n").trim();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(j.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked: the link is still shown in the details
    }
  };

  return (
    <Modal
      open={!!job}
      onClose={onClose}
      className="job-modal"
      icon="briefcase"
      title={j.title}
      subtitle={[j.company, j.location].filter(Boolean).join(" · ")}
      footer={
        j.link && (
          <>
            <button type="button" className="btn soft" onClick={copy}><Icon name={copied ? "check" : "link"} />{copied ? "Copied" : "Copy link"}</button>
            <a className="btn primary" href={j.link} target="_blank" rel="noreferrer"><Icon name="link" />Open on {source}</a>
          </>
        )
      }
    >
      {job && (
        <div className="jm">
          <div className="jm-top">
            <span className={`rp-score ${level}`} title="Match with the skills in your CV">
              {level === "none" ? <b>–</b> : <><b>{j.score}</b><small>score</small></>}
            </span>
            <div className="rp-tags">
              <span className={j.workType === "Remote" ? "chip ok" : "chip"}>{j.workType}</span>
              {(j.visa.tier === "sponsorship" || j.visa.tier === "relocation") && <span className="chip ok">{j.visa.label}</span>}
              {j.visa.tier === "blocked" && <span className="chip warn">{j.visa.label}</span>}
              {j.seniority && <span className="chip">{j.seniority}</span>}
              {j.employmentType && <span className="chip">{j.employmentType}</span>}
              {j.years > 0 && <span className="chip">{j.years}+ yrs experience</span>}
            </div>
          </div>

          <dl className="jm-grid">
            <Row icon="building" label="Company">{j.company}</Row>
            <Row icon="pin" label="Location">{j.location}</Row>
            <Row icon="calendar" label="Posted">{j.postedAt}</Row>
            <Row icon="user" label="Applicants">{j.applicants}</Row>
            <Row icon="globe" label="Source">{source}{host && host !== source.toLowerCase() ? ` (${host})` : ""}</Row>
            <Row icon="search" label="Found in">{searchedIn(j.group)}</Row>
          </dl>

          {j.visa.tier !== "none" && j.visa.evidence && (
            <p className={`note ${j.visa.tier === "blocked" ? "warn-text" : "info"}`}>
              <Icon name="info" />{j.visa.label}: "{j.visa.evidence}"
            </p>
          )}

          {j.matched.length > 0 && (
            <section className="jm-sec">
              <h4>Skills from your CV found in this posting ({j.matched.length})</h4>
              <ul className="chips">{j.matched.map((k) => <li key={k} className="chip skill">{k}</li>)}</ul>
            </section>
          )}

          <section className="jm-sec">
            <h4>Job description</h4>
            {description ? <div className="jm-text">{description}</div> : <p className="note">This posting has no description. Open it on {source} to read it.</p>}
          </section>

          {j.link && (
            <p className="note jm-src">Source link: <a href={j.link} target="_blank" rel="noreferrer">{j.link}</a></p>
          )}
        </div>
      )}
    </Modal>
  );
}
