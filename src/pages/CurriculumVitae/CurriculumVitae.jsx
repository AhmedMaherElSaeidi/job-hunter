import CvPanel from "../../components/CurriculumVitae/CvPanel/CvPanel";
import CvPreview from "../../components/CurriculumVitae/CvPreview/CvPreview";
import "./CurriculumVitae.scss";

const CurriculumVitae = () => {
  return (
    <div className="cv-page">
      <div className="col cv-side">
        <CvPanel />
      </div>
      <div className="col cv-main">
        <CvPreview />
      </div>
    </div>
  );
}

export default CurriculumVitae