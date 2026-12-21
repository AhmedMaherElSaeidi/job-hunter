// "certificates" sections: name, provider (issuer) and issue date.
import DateField from "../../../shared/DateField/DateField";
import PillGroup from "../../../shared/PillGroup/PillGroup";
import { DATE_FORMAT_OPTIONS } from "../../../../../constants/cvConstants";
import { parseCertificates } from "../../../../../utils/cvSections";
import { EMPTY_CERT } from "../../../../../utils/additionalDrafts";

function Editor({ draft, setDraft, labels }) {
  const update = (ci, patch) => setDraft({ ...draft, certsDraft: draft.certsDraft.map((x, k) => (k === ci ? { ...x, ...patch } : x)) });
  const remove = (ci) => setDraft({ ...draft, certsDraft: draft.certsDraft.filter((_, k) => k !== ci) });

  return (
    <>
      {draft.certsDraft.map((cert, ci) => (
        <div key={ci} className="cv-edit-entry">
          <div className="cv-edit-grid">
            <label className="cv-edit-field">
              <span>{labels.name}</span>
              <input type="text" value={cert.name} onChange={(e) => update(ci, { name: e.target.value })} placeholder={labels.namePlaceholder} />
            </label>
            <label className="cv-edit-field">
              <span>{labels.provider}</span>
              <input type="text" value={cert.provider} onChange={(e) => update(ci, { provider: e.target.value })} placeholder={labels.providerPlaceholder} />
            </label>
            <div className="cv-edit-field cv-cert-date">
              <span>{labels.dateLabel}</span>
              <DateField label={labels.dateLabel} value={cert.issueDate} format={cert.dateFormat} onChange={(v) => update(ci, { issueDate: v })} />
            </div>
          </div>
          <PillGroup label={labels.dateFormatLabel} options={DATE_FORMAT_OPTIONS} value={cert.dateFormat} onChange={(v) => update(ci, { dateFormat: v })} />
          <div className="cv-edit-foot">
            <button type="button" className="cv-act-btn" onClick={() => remove(ci)}>{labels.remove}</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, certsDraft: [...draft.certsDraft, { ...EMPTY_CERT }] })}>
          {labels.add}
        </button>
      </div>
    </>
  );
}

function View({ section, hl, labels }) {
  const items = parseCertificates(section);
  if (items.length === 0) return <p className="cv-empty">{labels.empty}</p>;
  return (
    <div className="cv-cert-list">
      {items.map((c, ci) => (
        <article key={ci} className="cv-cert-item">
          <div className="cv-exp-head">
            <div className="cv-exp-primary">
              <h5>{hl(c.name)}</h5>
              {c.provider && <p className="cv-cert-provider">{hl(c.provider)}</p>}
            </div>
            {c.issueDate && <span className="cv-date-pill">{c.issueDate}</span>}
          </div>
        </article>
      ))}
    </div>
  );
}

/** Body of a certificates section, configured from additionalConfig.js. */
export default function CertificatesBody({ editing, config, ...props }) {
  return editing ? <Editor {...props} labels={config.labels} /> : <View {...props} labels={config.labels} />;
}
