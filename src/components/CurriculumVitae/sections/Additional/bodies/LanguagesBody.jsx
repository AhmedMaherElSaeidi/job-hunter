// "languages" sections: a language and how well it is spoken.
import { LANGUAGE_LEVELS, LANGUAGE_OPTIONS, OTHER_VALUE } from "../../../../../constants/cvConstants";
import { parseLanguages } from "../../../../../utils/cvSections";
import { EMPTY_LANG } from "../../../../../utils/additionalDrafts";

function Editor({ draft, setDraft, labels }) {
  const update = (li, patch) => setDraft({ ...draft, langsDraft: draft.langsDraft.map((x, k) => (k === li ? { ...x, ...patch } : x)) });
  const remove = (li) => setDraft({ ...draft, langsDraft: draft.langsDraft.filter((_, k) => k !== li) });

  return (
    <>
      {draft.langsDraft.map((lang, li) => (
        <div key={li} className="cv-edit-lang-row">
          <div className="cv-edit-field">
            <span>{labels.language}</span>
            <select value={lang.language} onChange={(e) => update(li, { language: e.target.value })}>
              <option value="">{labels.languagePlaceholder}</option>
              {LANGUAGE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              <option value={OTHER_VALUE}>Other...</option>
            </select>
            {lang.language === OTHER_VALUE && (
              <input type="text" value={lang.langOther} onChange={(e) => update(li, { langOther: e.target.value })} placeholder={labels.languageOtherPlaceholder} />
            )}
          </div>
          <div className="cv-edit-field">
            <span>{labels.level}</span>
            <select value={lang.level} onChange={(e) => update(li, { level: e.target.value })}>
              <option value="">{labels.levelPlaceholder}</option>
              {LANGUAGE_LEVELS.map((o) => <option key={o} value={o}>{o}</option>)}
              <option value={OTHER_VALUE}>Other...</option>
            </select>
            {lang.level === OTHER_VALUE && (
              <input type="text" value={lang.levelOther} onChange={(e) => update(li, { levelOther: e.target.value })} placeholder={labels.levelOtherPlaceholder} />
            )}
          </div>
          <button type="button" className="cv-act-btn" onClick={() => remove(li)}>{labels.remove}</button>
        </div>
      ))}
      <div>
        <button type="button" className="cv-act-btn" onClick={() => setDraft({ ...draft, langsDraft: [...draft.langsDraft, { ...EMPTY_LANG }] })}>
          {labels.add}
        </button>
      </div>
    </>
  );
}

function View({ section, labels }) {
  const items = parseLanguages(section);
  if (items.length === 0) return <p className="cv-empty">{labels.empty}</p>;
  return (
    <div className="cv-lang-list">
      {items.map((l, li) => (
        <span key={li} className="cv-lang-pill">
          <b>{l.language}</b>
          {l.level && <span className="cv-lang-level">{l.level}</span>}
        </span>
      ))}
    </div>
  );
}

/** Body of a languages section, configured from additionalConfig.js. */
export default function LanguagesBody({ editing, config, ...props }) {
  return editing ? <Editor {...props} labels={config.labels} /> : <View {...props} labels={config.labels} />;
}
