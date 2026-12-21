// "text" sections: free paragraphs.
import { ParagraphsEditor, ParagraphsViewer } from "../../../shared/ParagraphsView/ParagraphsView";

/** Body of a text-based additional section, configured from additionalConfig.js. */
export default function TextBody({ editing, config, draft, setDraft, section, hl }) {
  const { labels } = config;
  return editing ? (
    <ParagraphsEditor
      value={draft.textDraft}
      onChange={(val) => setDraft({ ...draft, textDraft: val })}
      rows={labels.rows}
      placeholder={labels.placeholder}
    />
  ) : (
    <ParagraphsViewer paragraphs={section.paragraphs} hl={hl} emptyText={labels.empty} />
  );
}
