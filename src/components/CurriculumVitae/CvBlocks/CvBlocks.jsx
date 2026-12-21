import { useCallback, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useCvStore } from "../../../hooks/useCvStore";
import { CORE_SECTION, EXTRA_PRESETS } from "../../../constants/cvConstants";
import { additionalKey, buildCvSections, extractCvSkills, hasPersonalData, hasSkillsData } from "../../../utils/cvSections";
import { useHighlight } from "../../../hooks/useHighlight";
import { keepInPlace } from "../../../utils/scrollAnchor";
import PersonalInfoCard from "../PersonalInfoCard/PersonalInfoCard";
import SummaryCard from "../SummaryCard/SummaryCard";
import SkillsCard from "../SkillsCard/SkillsCard";
import ExperienceCard from "../ExperienceCard/ExperienceCard";
import EducationCard from "../EducationCard/EducationCard";
import AdditionalCard from "../AdditionalCard/AdditionalCard";
import SortableItem from "../SortableItem/SortableItem";
import "./CvBlocks.scss";

const CORE_TITLES = {
  [CORE_SECTION.SUMMARY]: "Professional Summary",
  [CORE_SECTION.EXPERIENCE]: "Experience",
  [CORE_SECTION.INTERNSHIPS]: "Internships",
  [CORE_SECTION.EDUCATION]: "Education",
  [CORE_SECTION.SKILLS]: "Skills",
};

export default function CvBlocks({ cv, skills }) {
  const updateSection = useCvStore((s) => s.updateSection);
  const removeSection = useCvStore((s) => s.removeSection);
  const setOrder = useCvStore((s) => s.setOrder);
  const sections = useMemo(() => buildCvSections(cv), [cv]);
  const { personal, summary, skills: cvSkills, experience, internships, education, additional, order } = sections;
  // Highlight the skills listed in this CV, plus any from a ranking profile.
  const highlightTerms = useMemo(() => ({ ...extractCvSkills(sections), ...skills }), [sections, skills]);
  const hl = useHighlight(highlightTerms);
  const scratch = Boolean(cv.scratch);
  const edits = cv.edits || {};
  const removed = new Set(edits.removed || []);
  const [customTitle, setCustomTitle] = useState("");

  // Folding: the sections the user folded, and a drag in progress (which folds every section to its title).
  const [folded, setFolded] = useState(() => new Set());
  const [dragging, setDragging] = useState(false);
  const [lockedHeight, setLockedHeight] = useState(null); // keeps the page as tall as it was while sections are folded
  const listRef = useRef(null);
  const dragStarted = useRef(false);

  const toggleFold = useCallback((key) => {
    setFolded((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const saveAdditionalSection = (idx, updated) => {
    const next = updated
      ? additional.map((s, i) => (i === idx ? updated : s))
      : additional.filter((_, i) => i !== idx);
    updateSection("additional", next);
  };

  const removeAdditionalSection = (idx) => {
    updateSection("additional", additional.filter((_, i) => i !== idx));
  };

  const addCustomSection = (title, kind = "entries") => {
    const clean = title.trim();
    if (!clean) return;
    const id = `custom-${Date.now()}`;
    const base =
      kind === "chips"
        ? { id, title: clean, kind: "chips", groups: [] }
        : kind === "certificates"
          ? { id, title: clean, kind: "certificates", items: [] }
          : kind === "languages"
            ? { id, title: clean, kind: "languages", items: [] }
            : { id, title: clean, kind: "entries", entries: [] };
    updateSection("additional", [...additional, base]);
    setCustomTitle("");
  };

  const showPersonal = !removed.has("personal") && (scratch || "personal" in edits || hasPersonalData(personal));
  const show = {
    [CORE_SECTION.SUMMARY]: !removed.has("summary") && (scratch || "summary" in edits || summary.paragraphs.length > 0),
    [CORE_SECTION.EXPERIENCE]: !removed.has("experience") && (scratch || "experience" in edits || experience.length > 0),
    [CORE_SECTION.INTERNSHIPS]: !removed.has("internships") && ("internships" in edits || internships.length > 0),
    [CORE_SECTION.EDUCATION]: !removed.has("education") && (scratch || "education" in edits || education.length > 0),
    [CORE_SECTION.SKILLS]: !removed.has("skills") && (scratch || "skills" in edits || hasSkillsData(cvSkills)),
  };

  const missingCore = [
    !showPersonal && ["Personal Information", () => updateSection("personal", personal)],
    !show.summary && ["Professional Summary", () => updateSection("summary", { paragraphs: [] })],
    !show.experience && ["Experience", () => updateSection("experience", [])],
    !show.internships && ["Internships", () => updateSection("internships", [])],
    !show.education && ["Education", () => updateSection("education", [])],
    !show.skills && ["Skills", () => updateSection("skills", { groups: [] })],
  ].filter(Boolean);

  const existingTitles = new Set(additional.map((s) => s.title.toLowerCase()));
  const availablePresets = EXTRA_PRESETS.filter(([t]) => !existingTitles.has(t.toLowerCase()));

  // Sections on screen, in the order the user arranged them. The PDF uses the same order.
  const additionalByKey = new Map(additional.map((s, i) => [additionalKey(s, i), { section: s, index: i }]));
  const visibleKeys = order.filter((k) => (k in show ? show[k] : additionalByKey.has(k)));

  const cardOf = (key) => listRef.current?.querySelector(`[data-cv-key="${CSS.escape(key)}"]`);

  // Fold every section at the moment a handle is pressed, before dnd-kit measures the list, so it measures
  // the folded list. The pressed card is kept under the pointer. A press that never becomes a drag unfolds again.
  const foldAll = (event, card) => {
    if (dragging || !event.isPrimary || event.button !== 0 || !listRef.current) return;
    dragStarted.current = false;
    const height = listRef.current.offsetHeight;
    keepInPlace(card, () =>
      flushSync(() => {
        setLockedHeight(height);
        setDragging(true);
      }),
    );
    const release = () => {
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      if (!dragStarted.current) unfoldAll(card);
    };
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
  };

  const unfoldAll = (card, reorder) =>
    keepInPlace(card, () =>
      flushSync(() => {
        reorder?.();
        setDragging(false);
        setLockedHeight(null);
      }),
    );

  const handleDragStart = () => {
    dragStarted.current = true;
  };

  const handleDragCancel = ({ active }) => unfoldAll(cardOf(active.id));

  const handleDragEnd = ({ active, over }) => {
    let reorder;
    if (over && active.id !== over.id) {
      const moved = arrayMove(visibleKeys, visibleKeys.indexOf(active.id), visibleKeys.indexOf(over.id));
      let next = 0;
      reorder = () => setOrder(order.map((k) => (visibleKeys.includes(k) ? moved[next++] : k)));
    }
    if (dragging) unfoldAll(cardOf(active.id), reorder);
    else reorder?.();
  };

  const labelFor = (key) => CORE_TITLES[key] ?? additionalByKey.get(key)?.section.title ?? "section";

  const renderCard = (key, handle) => {
    switch (key) {
      case CORE_SECTION.SUMMARY:
        return <SummaryCard handle={handle} summary={summary} hl={hl} onSave={(val) => updateSection("summary", val)} onRemove={() => removeSection("summary")} />;
      case CORE_SECTION.EXPERIENCE:
        return <ExperienceCard handle={handle} entries={experience} hl={hl} onSave={(val) => updateSection("experience", val)} onRemove={() => removeSection("experience")} />;
      case CORE_SECTION.INTERNSHIPS:
        return (
          <ExperienceCard
            handle={handle}
            title="Internships"
            addLabel="+ Add internship"
            emptyText="No internships added yet. Click Edit to add one."
            entries={internships}
            hl={hl}
            onSave={(val) => updateSection("internships", val)}
            onRemove={() => removeSection("internships")}
          />
        );
      case CORE_SECTION.EDUCATION:
        return <EducationCard handle={handle} entries={education} hl={hl} onSave={(val) => updateSection("education", val)} onRemove={() => removeSection("education")} />;
      case CORE_SECTION.SKILLS:
        return <SkillsCard handle={handle} skillsSection={cvSkills} profileSkills={skills} onSave={(val) => updateSection("skills", val)} onRemove={() => removeSection("skills")} />;
      default: {
        const { section, index } = additionalByKey.get(key);
        return (
          <AdditionalCard
            handle={handle}
            section={section}
            profileSkills={skills}
            hl={hl}
            onSave={(val) => saveAdditionalSection(index, val)}
            onRemove={() => removeAdditionalSection(index)}
          />
        );
      }
    }
  };

  return (
    <div className="cv-blocks">
      {showPersonal && (
        <PersonalInfoCard personal={personal} onSave={(val) => updateSection("personal", val)} onRemove={() => removeSection("personal")} />
      )}
      {visibleKeys.length > 1 && (
        <div className="cv-order-note">
          <p className="note">
            Drag a section by its handle to reorder it. The others fold up while you drag, so they are easy to place.
            The downloaded PDF follows this order, and personal information always stays on top.
          </p>
          <span className="cv-fold-all">
            <button type="button" className="link" onClick={() => setFolded(new Set(visibleKeys))}>Collapse all</button>
            <button type="button" className="link" onClick={() => setFolded(new Set())}>Expand all</button>
          </span>
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={handleDragCancel}>
        <SortableContext items={visibleKeys} strategy={verticalListSortingStrategy}>
          <div ref={listRef} className="cv-sections" style={lockedHeight ? { minHeight: lockedHeight } : undefined}>
            {visibleKeys.map((key) => (
              <SortableItem
                key={key}
                id={key}
                label={labelFor(key)}
                collapsed={folded.has(key)}
                dragging={dragging}
                onToggle={() => toggleFold(key)}
                onGripDown={foldAll}
              >
                {(handle) => renderCard(key, handle)}
              </SortableItem>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="panel cv-add-sec-bar">
        <div className="cv-add-sec-presets">
          <span className="note">Add another section:</span>
          {missingCore.map(([t, addFn]) => (
            <button key={t} type="button" className="cv-act-btn" onClick={addFn}>+ {t}</button>
          ))}
          {availablePresets.map(([t, k]) => (
            <button key={t} type="button" className="cv-act-btn" onClick={() => addCustomSection(t, k)}>+ {t}</button>
          ))}
        </div>
        <div className="row add">
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomSection(customTitle)}
            placeholder="Custom section title (e.g. Research)"
          />
          <button type="button" className="btn" onClick={() => addCustomSection(customTitle)}>Add section</button>
        </div>
      </div>
    </div>
  );
}
