import { useState } from "react";
import SectionCard from "../SectionCard/SectionCard";
import ProjectsBody from "../ProjectsBody/ProjectsBody";
import CoursesBody from "../CoursesBody/CoursesBody";
import PublicationsBody from "../PublicationsBody/PublicationsBody";
import AwardsBody from "../AwardsBody/AwardsBody";
import ExtraEntriesBody from "../ExtraEntriesBody/ExtraEntriesBody";
import CertificatesBody from "../CertificatesBody/CertificatesBody";
import LanguagesBody from "../LanguagesBody/LanguagesBody";
import ChipsBody from "../ChipsBody/ChipsBody";
import TextBody from "../TextBody/TextBody";
import { resolveSectionType } from "../../../constants/cvSectionTypes";
import { ADDITIONAL_DRAFTS } from "../../../utils/additionalDrafts";
import "./AdditionalCard.scss";

// type id -> the component that draws it
const BODIES = {
  projects: ProjectsBody,
  courses: CoursesBody,
  publications: PublicationsBody,
  awards: AwardsBody,
  entries: ExtraEntriesBody,
  certificates: CertificatesBody,
  languages: LanguagesBody,
  interests: ChipsBody,
  chips: ChipsBody,
  text: TextBody,
};

/**
 * One extra section of the CV (Projects, Courses, Certifications, Languages, Interests, custom...).
 * It only owns the edit/save state. What a section asks for comes from its type (constants/cvSectionTypes.js),
 * the form values come from utils/additionalDrafts.js, and each kind of content has its own section component (ProjectsBody, CoursesBody...).
 */
export default function AdditionalCard({ section, profileSkills, hl, onSave, onRemove, handle }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const type = resolveSectionType(section);
  const drafts = ADDITIONAL_DRAFTS[type.kind];
  const Body = BODIES[type.id];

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
