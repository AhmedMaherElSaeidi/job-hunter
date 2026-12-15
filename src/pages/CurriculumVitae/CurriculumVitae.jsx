import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import AdditionalForm from '../../components/CurriculumVitae/AdditionalForm/AdditionalForm';
import CvPreview from '../../components/CurriculumVitae/CvPreview/CvPreview';
import EducationForm from '../../components/CurriculumVitae/EducationForm/EducationForm';
import EntryListForm from '../../components/CurriculumVitae/EntryListForm/EntryListForm';
import ProfileForm from '../../components/CurriculumVitae/ProfileForm/ProfileForm';
import SectionCard from '../../components/CurriculumVitae/SectionCard/SectionCard';
import SkillsForm from '../../components/CurriculumVitae/SkillsForm/SkillsForm';
import SortableSection from '../../components/CurriculumVitae/SortableSection/SortableSection';
import SummaryForm from '../../components/CurriculumVitae/SummaryForm/SummaryForm';
import { SECTION, SECTION_TITLES } from '../../constants/cvConstants';
import { useCvController } from '../../controller/cvController';
import { downloadCvPdf } from '../../services/cvPdfService';
import './CurriculumVitae.scss';

export default function CurriculumVitae() {
  const { cv, setSectionOrder, reset, ...actions } = useCvController();
  const [downloading, setDownloading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = cv.sectionOrder.indexOf(active.id);
    const to = cv.sectionOrder.indexOf(over.id);
    setSectionOrder(arrayMove(cv.sectionOrder, from, to));
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadCvPdf(cv);
    } catch (error) {
      console.error(error);
      window.alert('Could not generate the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Clear everything and start a new CV?')) reset();
  };

  const renderSectionBody = (key) => {
    switch (key) {
      case SECTION.SUMMARY:
        return <SummaryForm summary={cv.summary} actions={actions} />;
      case SECTION.EXPERIENCE:
        return (
          <EntryListForm listKey={SECTION.EXPERIENCE} items={cv.experience} actions={actions} />
        );
      case SECTION.INTERNSHIPS:
        return (
          <EntryListForm
            listKey={SECTION.INTERNSHIPS}
            items={cv.internships}
            actions={actions}
            roleLabel="Internship title"
            addLabel="Add internship"
            currentLabel="I'm currently interning here"
          />
        );
      case SECTION.EDUCATION:
        return <EducationForm items={cv.education} actions={actions} />;
      case SECTION.SKILLS:
        return <SkillsForm items={cv.skills} actions={actions} />;
      case SECTION.ADDITIONAL:
        return <AdditionalForm items={cv.additional} actions={actions} />;
      default:
        return null;
    }
  };

  return (
    <main className="cv-page">
      <header className="cv-page__header">
        <h1>Your Curriculum Vitae</h1>
        <div className="cv-page__actions">
          <button type="button" className="cv-btn" onClick={handleReset}>
            Start over
          </button>
          <button
            type="button"
            className="cv-btn cv-btn--primary"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? 'Preparing…' : 'Download PDF'}
          </button>
        </div>
      </header>

      <div className="cv-page__layout">
        <div className="cv-page__editor">
          {/* Profile stays pinned: it is always the header of the PDF. */}
          <SectionCard title="Profile">
            <ProfileForm profile={cv.profile} actions={actions} />
          </SectionCard>

          <p className="cv-page__hint">
            Drag the ⠿ handle to reorder sections. The PDF follows this order.
          </p>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={cv.sectionOrder} strategy={verticalListSortingStrategy}>
              {cv.sectionOrder.map((key) => (
                <SortableSection key={key} id={key} title={SECTION_TITLES[key]}>
                  {renderSectionBody(key)}
                </SortableSection>
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <aside className="cv-page__preview">
          <CvPreview cv={cv} />
        </aside>
      </div>
    </main>
  );
}
