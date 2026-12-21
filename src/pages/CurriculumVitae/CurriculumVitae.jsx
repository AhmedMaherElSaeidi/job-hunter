import CvPanel from "../../components/CurriculumVitae/CvPanel/CvPanel";
import CvPreview from "../../components/CurriculumVitae/CvPreview/CvPreview";
import { useCvStore } from "../../hooks/useCvStore";
import "./CurriculumVitae.scss";

const CurriculumVitae = () => {
  const hasCv = useCvStore((s) => Boolean(s.cv));

  return (
    <div className={`cv-page${hasCv ? "" : " empty"}`}>
      <div className="col cv-side">
        <CvPanel />
      </div>
      {hasCv && (
        <div className="col cv-main">
          <CvPreview />
        </div>
      )}
    </div>
  );
}

export default CurriculumVitae