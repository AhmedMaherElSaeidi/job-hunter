// "entries" sections: a title, and (depending on the section config's `fields`) a provider, date, URLs and detail lines.
import Icon from "../../../../Icon/Icon";
import { GroupChipsEditor } from "../../../shared/ChipsList/ChipsList";
import DateModeFields from "../../../shared/DateModeFields/DateModeFields";
import LinksField from "../../../shared/LinksField/LinksField";
import SortableGroups from "../../../shared/SortableGroups/SortableGroups";
import { extractEntryLinks, formatUrlDisplay, normalizeUrl } from "../../../../../utils/cvSections";
import { EMPTY_ENTRY } from "../../../../../utils/additionalDrafts";

let nextUid = 0;
const withUid = (entry) => ({ ...entry, _uid: entry._uid || `ent-${++nextUid}` });

function EntryDraftCard({ ent, index, fields, labels, handle, submitted, onUpdate, onRemove }) {
  const missingTitle = submitted && !ent.title.trim();
  const titleField = (
    <label className={`cv-edit-field${missingTitle ? " is-invalid" : ""}`}>
      <span>{labels.title}<span className="cv-req" aria-hidden="true">*</span></span>
      <input
        type="text"
        required
        aria-invalid={missingTitle || undefined}
        value={ent.title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        placeholder={labels.titlePlaceholder}
      />
    </label>
  );

  return (
    <div className="cv-edit-entry">
      {handle && (
        <div className="cv-edit-group-head">
          {handle}
          <span>{labels.noun ? `${labels.noun} ${index + 1}` : `Entry ${index + 1}`}</span>
        </div>
      )}
      {fields.provider || fields.client ? (
        <div className="cv-edit-grid two">
          {titleField}
          <label className="cv-edit-field">
            <span>{fields.client ? (labels.client || "Client") : (labels.provider || "Provider")}</span>
            <input
              type="text"
              value={(fields.client ? ent.client : ent.provider) || ""}
              onChange={(e) => onUpdate(fields.client ? { client: e.target.value } : { provider: e.target.value })}
              placeholder={fields.client ? (labels.clientPlaceholder || "Client") : (labels.providerPlaceholder || "Provider")}
            />
          </label>
        </div>
      ) : (
        titleField
      )}
      {fields.tech && (
        <div className="cv-edit-field">
          <span>{labels.tech || "Technology"}</span>
          <GroupChipsEditor
            items={ent.tech || []}
            placeholder={labels.techPlaceholder || "Add technology..."}
            itemPlaceholder="Technology"
            onChange={(next) => onUpdate({ tech: next })}
          />
        </div>
      )}
      {fields.date && <DateModeFields value={ent} onChange={onUpdate} />}
      {fields.links && (
        <LinksField links={ent.links} onChange={(next) => onUpdate({ links: next })} />
      )}
      {fields.details && (
        <label className="cv-edit-field">
          <span>Details (one per line)</span>
          <textarea
            className="cv-textarea"
            rows={Math.min(5, Math.max(2, ent.linesText.split("\n").length))}
            value={ent.linesText}
            onChange={(e) => onUpdate({ linesText: e.target.value })}
            placeholder="One item per line"
          />
        </label>
      )}
      <div className="cv-edit-foot">
        <button type="button" className="cv-act-btn" onClick={onRemove}>{labels.remove}</button>
      </div>
    </div>
  );
}

function Editor({ draft, setDraft, fields, labels, sortable, submitted }) {
  const update = (ei, patch) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.map((x, k) => (k === ei ? { ...x, ...patch } : x)) });
  const remove = (ei) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.filter((_, k) => k !== ei) });
  const add = () => setDraft({ ...draft, entriesDraft: [...draft.entriesDraft, withUid({ ...EMPTY_ENTRY, links: [""] })] });

  const renderCard = (ent, ei, handle = null) => (
    <EntryDraftCard
      key={sortable ? undefined : ei}
      ent={ent}
      index={ei}
      fields={fields}
      labels={labels}
      handle={handle}
      submitted={submitted}
      onUpdate={(patch) => update(ei, patch)}
      onRemove={() => remove(ei)}
    />
  );

  return (
    <>
      {sortable ? (
        <SortableGroups
          items={draft.entriesDraft}
          label={labels.noun || "entry"}
          getId={(ent, i) => ent._uid || `entry-${i}`}
          onReorder={(next) => setDraft({ ...draft, entriesDraft: next })}
        >
          {(ent, ei, handle) => renderCard(ent, ei, handle)}
        </SortableGroups>
      ) : (
        draft.entriesDraft.map((ent, ei) => renderCard(ent, ei))
      )}
      <div>
        <button type="button" className="cv-act-btn" onClick={add}>
          {labels.add}
        </button>
      </div>
    </>
  );
}

function EntryItem({ entry, hl, handle = null }) {
  const { title, links, lines } = extractEntryLinks(entry);
  const bullets = lines.filter((l) => l.type === "li");
  const notes = lines.filter((l) => l.type === "ln");
  const tech = Array.isArray(entry.tech) ? entry.tech.filter(Boolean) : [];
  const hasProjectMeta = Boolean(entry.client || tech.length > 0);
  const hasHead = Boolean(title || entry.provider || hasProjectMeta || entry.date || links.length > 0);

  return (
    <article className={`cv-add-entry${handle ? " has-handle" : ""}`}>
      {handle}
      <div className="cv-add-entry-main">
        {hasHead && (
          <div className="cv-exp-head">
            <div className="cv-add-title-wrap">
              {(title || hasProjectMeta) && (
                <h5 className="cv-proj-heading">
                  {title && <span>{hl(title)}</span>}
                  {entry.client && <span>{title ? " " : ""}({hl(entry.client)})</span>}
                  {tech.length > 0 && <span>{(title || entry.client) ? " \u2014 " : ""}{hl(tech.join(", "))}</span>}
                </h5>
              )}
              {entry.provider && <p className="cv-cert-provider">{hl(entry.provider)}</p>}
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
            {entry.date && <span className="cv-date-pill">{entry.date}</span>}
          </div>
        )}
        {notes.map((n, k) => <p key={k} className="cv-note-line">{hl(n.text)}</p>)}
        {bullets.length > 0 && (
          <ul className="cv-bullets">
            {bullets.map((b, k) => <li key={k}>{hl(b.text)}</li>)}
          </ul>
        )}
      </div>
    </article>
  );
}

function View({ section, labels, hl, sortable, onSave }) {
  if (section.entries.length === 0) return <p className="cv-empty">{labels.empty}</p>;

  return (
    <div className="cv-add-entries">
      {sortable ? (
        <SortableGroups
          items={section.entries}
          label={labels.noun || "entry"}
          onReorder={(next) => onSave({ ...section, entries: next })}
        >
          {(e, _ei, handle) => <EntryItem entry={e} hl={hl} handle={handle} />}
        </SortableGroups>
      ) : (
        section.entries.map((e, ei) => <EntryItem key={ei} entry={e} hl={hl} />)
      )}
    </div>
  );
}

/** Body of any standard entries-based section, configured from additionalConfig.js. */
export default function EntriesBody({ editing, config, section, ...props }) {
  const fields = { ...config.fields, ...(section?.fields && !Array.isArray(section.fields) ? section.fields : {}) };
  const sortable = Boolean(config.sortable);
  return editing
    ? <Editor {...props} fields={fields} labels={config.labels} sortable={sortable} />
    : <View {...props} section={section} labels={config.labels} sortable={sortable} />;
}
