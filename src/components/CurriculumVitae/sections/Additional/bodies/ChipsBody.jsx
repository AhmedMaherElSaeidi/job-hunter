// "chips" sections: labelled groups of comma-separated items (Interests, ...). Groups can be dragged into order.
import { ChipsEditor, ChipsViewer } from "../../../shared/ChipsList/ChipsList";

/** Body of a chips-based additional section, configured from additionalConfig.js. */
export default function ChipsBody({ editing, config, draft, setDraft, section, profileSkills, onSave }) {
  const { labels } = config;
  return editing ? (
    <ChipsEditor
      groups={draft.groupsDraft}
      onChange={(next) => setDraft({ ...draft, groupsDraft: next })}
      sortLabel={labels.sortLabel}
      itemsPlaceholder={labels.placeholder}
    />
  ) : (
    <ChipsViewer
      groups={section.groups}
      profileSkills={profileSkills}
      sortLabel={labels.sortLabel}
      onReorder={(next) => onSave({ ...section, groups: next })}
      emptyText={labels.empty}
    />
  );
}
