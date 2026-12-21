// "entries" sections: a title, and (depending on the section config's `fields`) a date, URLs and detail lines.
import Icon from "../../../../Icon/Icon";
import DateModeFields from "../../../shared/DateModeFields/DateModeFields";
import { extractEntryLinks, formatUrlDisplay, normalizeUrl } from "../../../../../utils/cvSections";
import { EMPTY_ENTRY } from "../../../../../utils/additionalDrafts";

function Editor({ draft, setDraft, fields, labels }) {
  const update = (ei, patch) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.map((x, k) => (k === ei ? { ...x, ...patch } : x)) });
  const remove = (ei) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.filter((_, k) => k !== ei) });

  return (
    <>
      {draft.entriesDraft.map((ent, ei) => (
        <div key={ei} className="cv-edit-entry">
          {fields.provider ? (
            <div className="cv-edit-grid two">
              <label className="cv-edit-field">
                <span>{labels.title}</span>
                <input type="text" value={ent.title} onChange={(e) => update(ei, { title: e.target.value })} placeholder={labels.titlePlaceholder} />
              </label>
              <label className="cv-edit-field">
                <span>{labels.provider || "Provider"}</span>
                <input type="text" value={ent.provider || ""} onChange={(e) => update(ei, { provider: e.target.value })} placeholder={labels.providerPlaceholder || "Provider"} />
              </label>
            </div>
          ) : (
            <label className="cv-edit-field">
              <span>{labels.title}</span>
              <input type="text" value={ent.title} onChange={(e) => update(ei, { title: e.target.value })} placeholder={labels.titlePlaceholder} />
            </label>
          )}
          {fields.date && <DateModeFields value={ent} onChange={(patch) => update(ei, patch)} />}
          {fields.links && (
            <div className="cv-edit-links">
              <span className="cv-field-label">URLs</span>
              {ent.links.map((link, li) => (
                <div key={li} className="cv-edit-link-row">
                  <input type="text" value={link} onChange={(e) => update(ei, { links: ent.links.map((x, k) => (k === li ? e.target.value : x)) })} placeholder="https://..." />
                  <button
                    type="button"
                    className="cv-act-btn"
                    onClick={() => {
                      const next = ent.links.filter((_, k) => k !== li);
                      update(ei, { links: next.length ? next : [""] });
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div>
                <button type="button" className="cv-act-btn" onClick={() => update(ei, { links: [...ent.links, ""] })}>+ Add URL</button>
              </div>
            </div>
          )}
          {fields.details && (
            <label className="cv-edit-field">
              <span>Details (one per line)</span>
              <textarea
                className="cv-textarea"
                rows={Math.min(5, Math.max(2, ent.linesText.split("\n").length))}
                value={ent.linesText}
                onChange={(e) => update(ei, { linesText: e.target.value })}
                placeholder="One item per line"
              />
            </label>
          )}
          <div className="cv-edit-foot">
            <button type="button" className="cv-act-btn" onClick={() => remove(ei)}>{labels.remove}</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, entriesDraft: [...draft.entriesDraft, { ...EMPTY_ENTRY, links: [""] }] })}>
          {labels.add}
        </button>
      </div>
    </>
  );
}

function View({ section, labels, hl }) {
  if (section.entries.length === 0) return <p className="cv-empty">{labels.empty}</p>;
  return (
    <div className="cv-add-entries">
      {section.entries.map((e, ei) => {
        const { title, links, lines } = extractEntryLinks(e);
        const bullets = lines.filter((l) => l.type === "li");
        const notes = lines.filter((l) => l.type === "ln");
        return (
          <article key={ei} className="cv-add-entry">
            {(title || e.provider || e.date || links.length > 0) && (
              <div className="cv-exp-head">
                <div className="cv-add-title-wrap">
                  {title && <h5>{hl(title)}</h5>}
                  {e.provider && <p className="cv-cert-provider">{hl(e.provider)}</p>}
                  {links.length > 0 && (
                    <div className="cv-link-pills">
                      <span className="cv-link-prefix">URL:</span>
                      {links.map((u, li) => (
                        <a key={li} className="cv-link-pill" href={normalizeUrl(u)} target="_blank" rel="noreferrer">
                          <Icon name="link" />
                          <span>{formatUrlDisplay(u)}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                {e.date && <span className="cv-date-pill">{e.date}</span>}
              </div>
            )}
            {notes.map((n, k) => <p key={k} className="cv-note-line">{hl(n.text)}</p>)}
            {bullets.length > 0 && (
              <ul className="cv-bullets">
                {bullets.map((b, k) => <li key={k}>{hl(b.text)}</li>)}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

/** Body of any standard entries-based section, configured from additionalConfig.js. */
export default function EntriesBody({ editing, config, section, ...props }) {
  const fields = { ...config.fields, ...(section?.fields && !Array.isArray(section.fields) ? section.fields : {}) };
  return editing
    ? <Editor {...props} fields={fields} labels={config.labels} />
    : <View {...props} section={section} labels={config.labels} />;
}
