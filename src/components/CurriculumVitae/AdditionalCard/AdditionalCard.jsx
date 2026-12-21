import { useState } from "react";
import SectionCard from "../SectionCard/SectionCard";
import EntriesBody from "../EntriesBody/EntriesBody";
import CertificatesBody from "../CertificatesBody/CertificatesBody";
import LanguagesBody from "../LanguagesBody/LanguagesBody";
import ChipsBody from "../ChipsBody/ChipsBody";
import TextBody from "../TextBody/TextBody";
import { resolveSectionType } from "../../../constants/cvSectionTypes";
import { ADDITIONAL_DRAFTS } from "../../../utils/additionalDrafts";
import "./AdditionalCard.scss";

const BODIES = { entries: EntriesBody, certificates: CertificatesBody, languages: LanguagesBody, chips: ChipsBody, text: TextBody };

/**
 * One extra section of the CV (Projects, Courses, Certifications, Languages, Interests, custom...).
 * It only owns the edit/save state. What a section asks for comes from its type (constants/cvSectionTypes.js),
 * the form values come from utils/additionalDrafts.js, and each kind of content has its own Body component.
 */
export default function AdditionalCard({ section, profileSkills, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const type = resolveSectionType(section);
  const drafts = ADDITIONAL_DRAFTS[type.kind];
  const Body = BODIES[type.kind];

  const startEdit = () => { setDraft(drafts.toDraft(section)); setEditing(true); };
  const save = () => {
    const next = drafts.fromDraft(draft);
    onSave(next && section.fields ? { ...next, fields: section.fields } : next); // keep the parts chosen when the section was created
    setEditing(false);
  };

  return (
    <SectionCard handle={handle} icon={type.icon} title={section.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing && draft ? (
        <div className="cv-edit-stack">
          <Body editing draft={draft} setDraft={setDraft} type={type} />
        </div>
      ) : (
        <Body section={section} type={type} hl={hl} profileSkills={profileSkills} onSave={onSave} />
      )}
    </SectionCard>
  );
}
