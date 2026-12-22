import { useState } from "react";
import SectionCard from "../../shared/SectionCard/SectionCard";
import { ChipsEditor, ChipsViewer } from "../../shared/ChipsList/ChipsList";
import { SKILLS_CONFIG as CFG } from "./skillsConfig";

export default function SkillsCard({ skillsSection, profileSkills, onSave, onRemove, handle, config = CFG }) {
  const [editing, setEditing] = useState(false);
  const [groups, setGroups] = useState([]);

  const startEdit = () => {
    const existing = (skillsSection.groups || []).map((g) => ({ label: g.label || "", items: [...g.items, ""] }));
    setGroups(existing.length ? existing : [{ label: "", items: [""] }]);
    setEditing(true);
  };

  const save = () => {
    const cleaned = groups
      .map((g) => ({
        label: g.label.trim(),
        items: (g.items || []).map((s) => s.trim()).filter(Boolean),
      }))
      .filter((g) => g.items.length > 0);
    onSave({ groups: cleaned });
    setEditing(false);
  };

  return (
    <SectionCard handle={handle} icon={config.icon} title={config.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <ChipsEditor
          groups={groups}
          onChange={setGroups}
          sortLabel={config.sortLabel}
          allowCategory
          allowAddRemove
          categoryPlaceholder={config.categoryPlaceholder}
          itemsPlaceholder={config.itemsPlaceholder}
          addLabel={config.addLabel}
        />
      ) : (
        <ChipsViewer
          groups={skillsSection.groups}
          profileSkills={profileSkills}
          sortLabel={config.sortLabel}
          onReorder={(next) => onSave({ groups: next })}
          emptyText={config.emptyText}
        />
      )}
    </SectionCard>
  );
}
