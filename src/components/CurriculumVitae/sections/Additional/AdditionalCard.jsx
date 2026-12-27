import { useState } from "react";
import SectionCard from "../../shared/SectionCard/SectionCard";
import EntriesBody from "./bodies/EntriesBody";
import CustomFieldsBody from "./bodies/CustomFieldsBody";
import CertificatesBody from "./bodies/CertificatesBody";
import LanguagesBody from "./bodies/LanguagesBody";
import ChipsBody from "./bodies/ChipsBody";
import TextBody from "./bodies/TextBody";
import { ADDITIONAL_CONFIGS } from "./additionalConfig";
import { resolveSectionType } from "../../../../constants/cvSectionTypes";
import { ADDITIONAL_DRAFTS } from "../../../../utils/additionalDrafts";
import "./AdditionalCard.scss";

const BODIES = {
  entries: EntriesBody,
  custom: CustomFieldsBody,
  certificates: CertificatesBody,
  languages: LanguagesBody,
  chips: ChipsBody,
  text: TextBody,
};

/**
 * One extra section of the CV (Projects, Courses, Certifications, Languages, Interests, custom...).
 * Section type recognition lives in constants/cvSectionTypes.js, per-section fields/labels live in additionalConfig.js,
 * and form drafts live in utils/additionalDrafts.js.
 */
const isCustomTitleField = (f) => f.type === "text" && /\btitle\b/i.test(f.label || "");

export default function AdditionalCard({ section, profileSkills, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const type = resolveSectionType(section);
  const config = ADDITIONAL_CONFIGS[type.id] || ADDITIONAL_CONFIGS[type.kind] || ADDITIONAL_CONFIGS.entries;
  const drafts = ADDITIONAL_DRAFTS[type.kind];
  const Body = BODIES[config.body] || EntriesBody;

  const startEdit = () => {
    setDraft(drafts.toDraft(section));
    setSubmitted(false);
    setError("");
    setEditing(true);
  };

  const updateDraft = (next) => {
    if (error) setError("");
    setDraft(next);
  };

  const validate = () => {
    if (type.kind === "entries" && draft.entriesDraft?.some((e) => !e.title.trim())) {
      return `${config.labels.title} is required.`;
    }
    if (type.kind === "certificates" && draft.certsDraft?.some((c) => !c.name.trim())) {
      return `${config.labels.name} is required.`;
    }
    if (type.kind === "custom") {
      const titleFields = (draft.fieldsDraft || []).filter(isCustomTitleField);
      const missing = titleFields.length > 0 && draft.entriesDraft?.some((entry) =>
        titleFields.some((f) => !String(entry.values?.[f.id] || "").trim())
      );
      if (missing) return "Title is required for every entry.";
    }
    return "";
  };

  const save = () => {
    const err = validate();
    if (err) {
      setSubmitted(true);
      setError(err);
      return;
    }
    const next = drafts.fromDraft(draft);
    onSave(next ? (next.fields ? next : section.fields ? { ...next, fields: section.fields } : next) : null);
    setEditing(false);
  };

  return (
    <SectionCard handle={handle} icon={type.icon} title={section.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing && draft ? (
        <div className="cv-edit-stack">
          {error && <p className="cv-form-err" role="alert">{error}</p>}
          <Body editing draft={draft} setDraft={updateDraft} section={section} config={config} submitted={submitted} />
        </div>
      ) : (
        <Body section={section} config={config} hl={hl} profileSkills={profileSkills} onSave={onSave} />
      )}
    </SectionCard>
  );
}
