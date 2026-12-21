import { useState } from "react";
import Icon from "../../Icon/Icon";
import SectionCard from "../SectionCard/SectionCard";
import DateModeFields from "../DateModeFields/DateModeFields";
import DateField from "../DateField/DateField";
import PillGroup from "../PillGroup/PillGroup";
import SortableGroups from "../SortableGroups/SortableGroups";
import { DATE_FORMAT_OPTIONS, DEFAULT_DATE_FORMAT, EDU_DATE_MODE, LANGUAGE_LEVELS, LANGUAGE_OPTIONS, OTHER_VALUE } from "../../../constants/cvConstants";
import { formatDateValue, inferDateFormat, toIsoDate } from "../../../utils/dateFormat";
import {
  extractEntryLinks,
  formatEducationDate,
  formatUrlDisplay,
  normalizeUrl,
  parseCertificates,
  parseEducationDate,
  parseLanguages,
} from "../../../utils/cvSections";
import "./AdditionalCard.scss";

const SUB_ICONS = [
  [/project/, "folder"],
  [/certif|award|achiev/, "award"],
  [/language/, "globe"],
  [/course|training|publication/, "book"],
  [/interest|hobb/, "tag"],
];
const sectionIcon = (title) => SUB_ICONS.find(([re]) => re.test(title.toLowerCase()))?.[1] ?? "file";
const isCertSection = (s) => s.kind === "certificates" || /certif/i.test(s.title || "");
const isLangSection = (s) => s.kind === "languages" || /language/i.test(s.title || "");
const isProjectSection = (s) => /project/i.test(s.title || "");

const EMPTY_ENTRY = { title: "", dateMode: EDU_DATE_MODE.RANGE, from: "", to: "", present: false, gradYear: "", gradMonth: "", links: [""], linesText: "" };
const EMPTY_CERT = { name: "", provider: "", issueDate: "", dateFormat: DEFAULT_DATE_FORMAT };
const EMPTY_LANG = { language: "", level: "", langOther: "", levelOther: "" };

/** Splits a stored value into the select choice and, when it is not in the list, the typed "Other" text. */
function toChoice(value, options) {
  const v = String(value || "").trim();
  if (!v) return { choice: "", other: "" };
  const hit = options.find((o) => o.toLowerCase() === v.toLowerCase());
  return hit ? { choice: hit, other: "" } : { choice: OTHER_VALUE, other: v };
}
const fromChoice = (choice, other) => (choice === OTHER_VALUE ? other : choice).trim();

function toDraft(s) {
  if (isLangSection(s)) {
    const list = parseLanguages(s).map((l) => {
      const lang = toChoice(l.language, LANGUAGE_OPTIONS);
      const level = toChoice(l.level, LANGUAGE_LEVELS);
      return { language: lang.choice, langOther: lang.other, level: level.choice, levelOther: level.other };
    });
    return { ...s, kind: "languages", langsDraft: list.length ? list : [{ ...EMPTY_LANG }] };
  }
  if (s.kind === "chips") {
    const groups = (s.groups || []).map((g) => ({ label: g.label || "", raw: g.items.join(", ") }));
    return { ...s, groupsDraft: groups.length ? groups : [{ label: "", raw: "" }] };
  }
  if (s.kind === "text") return { ...s, textDraft: (s.paragraphs || []).join("\n\n") };
  if (isCertSection(s)) {
    const list = parseCertificates(s).map((c) => ({ name: c.name || "", provider: c.provider || "", issueDate: toIsoDate(c.issueDate), dateFormat: inferDateFormat(c.issueDate) }));
    return { ...s, kind: "certificates", certsDraft: list.length ? list : [{ ...EMPTY_CERT }] };
  }
  const entries = (s.entries || []).map((e) => {
    const { title, links, lines } = extractEntryLinks(e);
    return { title, ...parseEducationDate(e.date), links: links.length ? links : [""], linesText: lines.map((l) => l.text).join("\n") };
  });
  return { ...s, entriesDraft: entries.length ? entries : [{ ...EMPTY_ENTRY, links: [""] }] };
}

function fromDraft(d) {
  if (d.kind === "languages") {
    const items = d.langsDraft
      .map((l) => ({ language: fromChoice(l.language, l.langOther), level: fromChoice(l.level, l.levelOther) }))
      .filter((l) => l.language);
    return items.length ? { id: d.id, title: d.title, kind: "languages", items } : null;
  }
  if (d.kind === "chips") {
    const groups = d.groupsDraft
      .map((g) => ({ label: g.label.trim(), items: g.raw.split(",").map((x) => x.trim()).filter(Boolean) }))
      .filter((g) => g.items.length > 0);
    return groups.length ? { id: d.id, title: d.title, kind: "chips", groups } : null;
  }
  if (d.kind === "text") {
    const paragraphs = d.textDraft.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
    return paragraphs.length ? { id: d.id, title: d.title, kind: "text", paragraphs } : null;
  }
  if (d.kind === "certificates") {
    const items = d.certsDraft
      .map((c) => ({ name: c.name.trim(), provider: c.provider.trim(), issueDate: formatDateValue(c.issueDate, c.dateFormat) }))
      .filter((c) => c.name || c.provider || c.issueDate);
    return items.length ? { id: d.id, title: d.title, kind: "certificates", items } : null;
  }
  const entries = d.entriesDraft
    .map((e) => ({
      title: e.title.trim(),
      date: formatEducationDate(e),
      links: (e.links || []).map((x) => x.trim()).filter(Boolean),
      lines: e.linesText.split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ type: "li", text })),
    }))
    .filter((e) => e.title || e.links.length || e.lines.length);
  return entries.length ? { id: d.id, title: d.title, kind: "entries", entries } : null;
}

export default function AdditionalCard({ section, profileSkills, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const startEdit = () => { setDraft(toDraft(section)); setEditing(true); };
  const save = () => { onSave(fromDraft(draft)); setEditing(false); };

  const certMode = isCertSection(section);
  const langMode = isLangSection(section);
  const projectMode = isProjectSection(section);
  const certItems = certMode ? parseCertificates(section) : [];
  const langItems = langMode ? parseLanguages(section) : [];

  const updateEntry = (ei, patch) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.map((x, k) => (k === ei ? { ...x, ...patch } : x)) });
  const removeEntry = (ei) => setDraft({ ...draft, entriesDraft: draft.entriesDraft.filter((_, k) => k !== ei) });
  const updateCert = (ci, patch) => setDraft({ ...draft, certsDraft: draft.certsDraft.map((x, k) => (k === ci ? { ...x, ...patch } : x)) });
  const removeCert = (ci) => setDraft({ ...draft, certsDraft: draft.certsDraft.filter((_, k) => k !== ci) });
  const updateLang = (li, patch) => setDraft({ ...draft, langsDraft: draft.langsDraft.map((x, k) => (k === li ? { ...x, ...patch } : x)) });
  const removeLang = (li) => setDraft({ ...draft, langsDraft: draft.langsDraft.filter((_, k) => k !== li) });

  return (
    <SectionCard handle={handle} icon={sectionIcon(section.title)} title={section.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing && draft ? (
        <div className="cv-edit-stack">
          {draft.kind === "languages" && (
            <>
              {draft.langsDraft.map((lang, li) => (
                <div key={li} className="cv-edit-lang-row">
                  <div className="cv-edit-field">
                    <span>Language</span>
                    <select value={lang.language} onChange={(e) => updateLang(li, { language: e.target.value })}>
                      <option value="">Select language</option>
                      {LANGUAGE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                      <option value={OTHER_VALUE}>Other...</option>
                    </select>
                    {lang.language === OTHER_VALUE && (
                      <input type="text" value={lang.langOther} onChange={(e) => updateLang(li, { langOther: e.target.value })} placeholder="Type the language" />
                    )}
                  </div>
                  <div className="cv-edit-field">
                    <span>Nativeness / Proficiency</span>
                    <select value={lang.level} onChange={(e) => updateLang(li, { level: e.target.value })}>
                      <option value="">Select level</option>
                      {LANGUAGE_LEVELS.map((o) => <option key={o} value={o}>{o}</option>)}
                      <option value={OTHER_VALUE}>Other...</option>
                    </select>
                    {lang.level === OTHER_VALUE && (
                      <input type="text" value={lang.levelOther} onChange={(e) => updateLang(li, { levelOther: e.target.value })} placeholder="Type your level" />
                    )}
                  </div>
                  <button type="button" className="cv-act-btn" onClick={() => removeLang(li)}>Remove</button>
                </div>
              ))}
              <div>
                <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, langsDraft: [...draft.langsDraft, { ...EMPTY_LANG }] })}>
                  + Add language
                </button>
              </div>
            </>
          )}

          {draft.kind === "chips" && (
            <SortableGroups items={draft.groupsDraft} label="group" onReorder={(next) => setDraft({ ...draft, groupsDraft: next })}>
              {(g, gi, handle) => (
                <div className="cv-edit-group">
                  {(handle || g.label) && (
                    <div className="cv-edit-group-head">
                      {handle}
                      {g.label && <span className="cv-field-label">{g.label}</span>}
                    </div>
                  )}
                  <input
                    type="text"
                    value={g.raw}
                    onChange={(e) => setDraft({ ...draft, groupsDraft: draft.groupsDraft.map((x, k) => (k === gi ? { ...x, raw: e.target.value } : x)) })}
                    placeholder="Comma-separated items"
                  />
                </div>
              )}
            </SortableGroups>
          )}

          {draft.kind === "text" && (
            <textarea className="cv-textarea" rows={4} value={draft.textDraft} onChange={(e) => setDraft({ ...draft, textDraft: e.target.value })} />
          )}

          {draft.kind === "certificates" && (
            <>
              {draft.certsDraft.map((cert, ci) => (
                <div key={ci} className="cv-edit-entry">
                  <div className="cv-edit-grid">
                    <label className="cv-edit-field">
                      <span>Certificate Name</span>
                      <input type="text" value={cert.name} onChange={(e) => updateCert(ci, { name: e.target.value })} placeholder="Certificate name" />
                    </label>
                    <label className="cv-edit-field">
                      <span>Provider</span>
                      <input type="text" value={cert.provider} onChange={(e) => updateCert(ci, { provider: e.target.value })} placeholder="Issuer / Organization" />
                    </label>
                    <div className="cv-edit-field cv-cert-date">
                      <span>Issue date</span>
                      <DateField label="Issue date" value={cert.issueDate} format={cert.dateFormat} onChange={(v) => updateCert(ci, { issueDate: v })} />
                    </div>
                  </div>
                  <PillGroup label="Date format" options={DATE_FORMAT_OPTIONS} value={cert.dateFormat} onChange={(v) => updateCert(ci, { dateFormat: v })} />
                  <div className="cv-edit-foot">
                    <button type="button" className="cv-act-btn" onClick={() => removeCert(ci)}>Remove certificate</button>
                  </div>
                </div>
              ))}
              <div>
                <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, certsDraft: [...draft.certsDraft, { ...EMPTY_CERT }] })}>
                  + Add certificate
                </button>
              </div>
            </>
          )}

          {draft.kind === "entries" && (
            <>
              {draft.entriesDraft.map((ent, ei) => (
                <div key={ei} className="cv-edit-entry">
                  <label className="cv-edit-field">
                    <span>{projectMode ? "Project Name" : "Title (optional)"}</span>
                    <input type="text" value={ent.title} onChange={(e) => updateEntry(ei, { title: e.target.value })} placeholder={projectMode ? "Project name" : "Title"} />
                  </label>
                  <DateModeFields value={ent} onChange={(patch) => updateEntry(ei, patch)} />
                  <div className="cv-edit-links">
                    <span className="cv-field-label">URLs</span>
                    {ent.links.map((link, li) => (
                      <div key={li} className="cv-edit-link-row">
                        <input
                          type="text"
                          value={link}
                          onChange={(e) => updateEntry(ei, { links: ent.links.map((x, k) => (k === li ? e.target.value : x)) })}
                          placeholder="https://..."
                        />
                        <button
                          type="button"
                          className="cv-act-btn"
                          onClick={() => {
                            const next = ent.links.filter((_, k) => k !== li);
                            updateEntry(ei, { links: next.length ? next : [""] });
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div>
                      <button type="button" className="cv-act-btn" onClick={() => updateEntry(ei, { links: [...ent.links, ""] })}>+ Add URL</button>
                    </div>
                  </div>
                  <label className="cv-edit-field">
                    <span>Details (one per line)</span>
                    <textarea
                      className="cv-textarea"
                      rows={Math.min(5, Math.max(2, ent.linesText.split("\n").length))}
                      value={ent.linesText}
                      onChange={(e) => updateEntry(ei, { linesText: e.target.value })}
                      placeholder="One item per line"
                    />
                  </label>
                  <div className="cv-edit-foot">
                    <button type="button" className="cv-act-btn" onClick={() => removeEntry(ei)}>
                      {projectMode ? "Remove project" : "Remove entry"}
                    </button>
                  </div>
                </div>
              ))}
              <div>
                <button
                  type="button"
                  className="cv-act-btn"
                  onClick={() => setDraft({ ...draft, entriesDraft: [...draft.entriesDraft, { ...EMPTY_ENTRY, links: [""] }] })}
                >
                  {projectMode ? "+ Add project" : "+ Add entry"}
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {langMode && (langItems.length > 0 ? (
            <div className="cv-lang-list">
              {langItems.map((l, li) => (
                <span key={li} className="cv-lang-pill">
                  <b>{l.language}</b>
                  {l.level && <span className="cv-lang-level">{l.level}</span>}
                </span>
              ))}
            </div>
          ) : (
            <p className="cv-empty">No languages added yet. Click Edit to add a language.</p>
          ))}

          {!langMode && section.kind === "chips" && (section.groups.some((g) => g.items.length > 0) ? (
            <div className="cv-skill-groups">
              <SortableGroups items={section.groups} label="group" onReorder={(next) => onSave({ ...section, groups: next })}>
                {(g, _gi, handle) => (
                  <div className="cv-skill-group inline">
                    {handle}
                    {g.label && <span className="cv-skill-cat">{g.label}:</span>}
                    <div className="cv-chips">
                      {g.items.map((item, k) => (
                        <span key={k} className={item.toLowerCase() in profileSkills ? "cv-chip hit" : "cv-chip"}>{item}</span>
                      ))}
                    </div>
                  </div>
                )}
              </SortableGroups>
            </div>
          ) : (
            <p className="cv-empty">No items added yet. Click Edit to add items.</p>
          ))}

          {section.kind === "text" && (section.paragraphs.length > 0 ? (
            <div className="cv-summary">
              {section.paragraphs.map((p, k) => <p key={k} className="cv-para">{hl(p)}</p>)}
            </div>
          ) : (
            <p className="cv-empty">No content added yet. Click Edit to write this section.</p>
          ))}

          {certMode && (certItems.length > 0 ? (
            <div className="cv-cert-list">
              {certItems.map((c, ci) => (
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
          ) : (
            <p className="cv-empty">No certificates added yet. Click Edit to add a certificate.</p>
          ))}

          {!certMode && section.kind === "entries" && (section.entries.length > 0 ? (
            <div className="cv-add-entries">
              {section.entries.map((e, ei) => {
                const { title, links, lines } = extractEntryLinks(e);
                const bullets = lines.filter((l) => l.type === "li");
                const notes = lines.filter((l) => l.type === "ln");
                return (
                  <article key={ei} className="cv-add-entry">
                    {(title || e.date || links.length > 0) && (
                      <div className="cv-exp-head">
                        <div className="cv-add-title-wrap">
                          {title && <h5>{hl(title)}</h5>}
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
          ) : (
            <p className="cv-empty">No {projectMode ? "projects" : "entries"} added yet. Click Edit to add one.</p>
          ))}
        </>
      )}
    </SectionCard>
  );
}