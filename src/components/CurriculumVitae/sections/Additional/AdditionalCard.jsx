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
export default function AdditionalCard({ section, profileSkills, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const type = resolveSectionType(section);
  const config = ADDITIONAL_CONFIGS[type.id] || ADDITIONAL_CONFIGS[type.kind] || ADDITIONAL_CONFIGS.entries;
  const drafts = ADDITIONAL_DRAFTS[type.kind];
  const Body = BODIES[config.body] || EntriesBody;

  const startEdit = () => {
    setDraft(drafts.toDraft(section));
    setEditing(true);
  };

  const save = () => {
    const next = drafts.fromDraft(draft);
    onSave(next ? (next.fields ? next : section.fields ? { ...next, fields: section.fields } : next) : null);
    setEditing(false);
  };

  return (
    <SectionCard handle={handle} icon={type.icon} title={section.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing && draft ? (
        <div className="cv-edit-stack">
          <Body editing draft={draft} setDraft={setDraft} section={section} config={config} />
        </div>
      ) : (
        <Body section={section} config={config} hl={hl} profileSkills={profileSkills} onSave={onSave} />
      )}
    </SectionCard>
  );
}
