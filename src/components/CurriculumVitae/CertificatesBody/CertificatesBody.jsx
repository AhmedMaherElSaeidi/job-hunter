// "certificates" sections: name, provider (issuer) and issue date. The only section type with a provider.
import DateField from "../DateField/DateField";
import PillGroup from "../PillGroup/PillGroup";
import { DATE_FORMAT_OPTIONS } from "../../../constants/cvConstants";
import { parseCertificates } from "../../../utils/cvSections";
import { EMPTY_CERT } from "../../../utils/additionalDrafts";

// Certificates are the only section with a provider (issuer).
const LABELS = {
  name: "Certificate Name",
  namePlaceholder: "Certificate name",
  provider: "Provider",
  providerPlaceholder: "Issuer / Organization",
  add: "+ Add certificate",
  remove: "Remove certificate",
  empty: "No certificates added yet. Click Edit to add a certificate.",
};

function Editor({ draft, setDraft }) {
  const L = LABELS;
  const update = (ci, patch) => setDraft({ ...draft, certsDraft: draft.certsDraft.map((x, k) => (k === ci ? { ...x, ...patch } : x)) });
  const remove = (ci) => setDraft({ ...draft, certsDraft: draft.certsDraft.filter((_, k) => k !== ci) });
  return (
    <>
      {draft.certsDraft.map((cert, ci) => (
        <div key={ci} className="cv-edit-entry">
          <div className="cv-edit-grid">
            <label className="cv-edit-field">
              <span>{L.name}</span>
              <input type="text" value={cert.name} onChange={(e) => update(ci, { name: e.target.value })} placeholder={L.namePlaceholder} />
            </label>
            <label className="cv-edit-field">
              <span>{L.provider}</span>
              <input type="text" value={cert.provider} onChange={(e) => update(ci, { provider: e.target.value })} placeholder={L.providerPlaceholder} />
            </label>
            <div className="cv-edit-field cv-cert-date">
              <span>Issue date</span>
              <DateField label="Issue date" value={cert.issueDate} format={cert.dateFormat} onChange={(v) => update(ci, { issueDate: v })} />
            </div>
          </div>
          <PillGroup label="Date format" options={DATE_FORMAT_OPTIONS} value={cert.dateFormat} onChange={(v) => update(ci, { dateFormat: v })} />
          <div className="cv-edit-foot">
            <button type="button" className="cv-act-btn" onClick={() => remove(ci)}>{L.remove}</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, certsDraft: [...draft.certsDraft, { ...EMPTY_CERT }] })}>
          {L.add}
        </button>
      </div>
    </>
  );
}

function View({ section, hl }) {
  const items = parseCertificates(section);
  if (items.length === 0) return <p className="cv-empty">{LABELS.empty}</p>;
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

/** Body of an additional section: its editor while editing, otherwise its view. */
export default function CertificatesBody({ editing, ...props }) {
  return editing ? <Editor {...props} /> : <View {...props} />;
}
