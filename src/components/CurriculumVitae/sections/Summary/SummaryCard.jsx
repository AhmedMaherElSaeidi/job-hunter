import { useState } from "react";
import SectionCard from "../../shared/SectionCard/SectionCard";
import { ParagraphsEditor, ParagraphsViewer } from "../../shared/ParagraphsView/ParagraphsView";
import { SUMMARY_CONFIG as CFG } from "./summaryConfig";

export default function SummaryCard({ summary, hl, onSave, onRemove, handle, config = CFG }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const startEdit = () => {
    setText((summary.paragraphs || []).join("\n\n"));
    setEditing(true);
  };

  const save = () => {
    const paragraphs = text
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean);
    onSave({ paragraphs });
    setEditing(false);
  };

  return (
    <SectionCard handle={handle} icon={config.icon} title={config.title} editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <ParagraphsEditor value={text} onChange={setText} rows={config.rows} placeholder={config.placeholder} />
      ) : (
        <ParagraphsViewer paragraphs={summary.paragraphs} hl={hl} emptyText={config.emptyText} />
      )}
    </SectionCard>
  );
}
