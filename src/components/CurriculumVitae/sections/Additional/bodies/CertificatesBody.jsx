// "certificates" sections: name, provider (issuer) and issue date.
import DateField from "../../../shared/DateField/DateField";
import PillGroup from "../../../shared/PillGroup/PillGroup";
import SortableGroups from "../../../shared/SortableGroups/SortableGroups";
import { DATE_FORMAT_OPTIONS } from "../../../../../constants/cvConstants";
import { parseCertificates } from "../../../../../utils/cvSections";
import { EMPTY_CERT } from "../../../../../utils/additionalDrafts";

let nextCertUid = 0;
const withUid = (c) => ({ ...c, _uid: c._uid || `cert-${++nextCertUid}` });

function Editor({ draft, setDraft, labels, submitted }) {
  const update = (ci, patch) => setDraft({ ...draft, certsDraft: draft.certsDraft.map((x, k) => (k === ci ? { ...x, ...patch } : x)) });
  const remove = (ci) => setDraft({ ...draft, certsDraft: draft.certsDraft.filter((_, k) => k !== ci) });

  return (
    <>
      <SortableGroups
        items={draft.certsDraft}
        label="certificate"
        getId={(c, i) => c._uid || `cert-${i}`}
        onReorder={(next) => setDraft({ ...draft, certsDraft: next })}
      >
        {(cert, ci, handle) => (
          <div className="cv-edit-entry">
            {handle && (
              <div className="cv-edit-group-head">
                {handle}
                <span>Certificate {ci + 1}</span>
              </div>
            )}
            <div className="cv-edit-grid">
              <label className={`cv-edit-field${submitted && !cert.name.trim() ? " is-invalid" : ""}`}>
                <span>{labels.name}<span className="cv-req" aria-hidden="true">*</span></span>
                <input
                  type="text"
                  required
                  aria-invalid={(submitted && !cert.name.trim()) || undefined}
                  value={cert.name}
                  onChange={(e) => update(ci, { name: e.target.value })}
                  placeholder={labels.namePlaceholder}
                />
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
        )}
      </SortableGroups>
      <div>
        <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, certsDraft: [...draft.certsDraft, withUid({ ...EMPTY_CERT })] })}>
          {labels.add}
        </button>
      </div>
    </>
  );
}

function View({ section, hl, labels, onSave }) {
  const items = parseCertificates(section);
  if (items.length === 0) return <p className="cv-empty">{labels.empty}</p>;

  const reorder = (next) =>
    onSave({
      id: section.id,
      title: section.title,
      kind: "certificates",
      items: next,
      ...(section.custom ? { custom: true } : {}),
    });

  return (
    <div className="cv-cert-list">
      <SortableGroups items={items} label="certificate" onReorder={reorder}>
        {(c, _ci, handle) => (
          <article className="cv-cert-item">
            <div className="cv-exp-head">
              <div className={handle ? "cv-exp-title-row" : "cv-exp-primary"}>
                {handle}
                <div className="cv-exp-primary">
                  <h5>{hl(c.name)}</h5>
                  {c.provider && <p className="cv-cert-provider">{hl(c.provider)}</p>}
                </div>
              </div>
              {c.issueDate && <span className="cv-date-pill">{c.issueDate}</span>}
            </div>
          </article>
        )}
      </SortableGroups>
    </div>
  );
}

/** Body of a certificates section, configured from additionalConfig.js. */
export default function CertificatesBody({ editing, config, ...props }) {
  return editing ? <Editor {...props} labels={config.labels} /> : <View {...props} labels={config.labels} />;
}
