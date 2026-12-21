import { useMemo, useState } from "react";
import Card from "../../Card/Card";
import FilePick from "../shared/FilePick/FilePick";
import Icon from "../../Icon/Icon";
import { useCvStore } from "../../../hooks/useCvStore";
import { buildCvSections, extractCvSkillList } from "../../../utils/cvSections";
import "./CvPanel.scss";

/**
 * Upload / build-from-scratch panel.
 * `skills` (your ranking profile) and `onUploaded(cv, newSkills)` are optional hooks for the job-search side.
 */
const NO_SKILLS = {};

export default function CvPanel({ skills = NO_SKILLS, onUploaded }) {
  const cv = useCvStore((s) => s.cv);
  const busy = useCvStore((s) => s.busy);
  const error = useCvStore((s) => s.error);
  const uploadCv = useCvStore((s) => s.uploadCv);
  const createBlankCv = useCvStore((s) => s.createBlankCv);
  const removeCv = useCvStore((s) => s.removeCv);
  const downloadPdf = useCvStore((s) => s.downloadPdf);
  const downloadDocx = useCvStore((s) => s.downloadDocx);

  const [drag, setDrag] = useState(false);
  const [downloading, setDownloading] = useState(""); // "pdf" | "docx" | ""
  const [downloadError, setDownloadError] = useState("");

  // Skills are read from the CV itself (its Skills section and technology-style lists).
  const skillCount = useMemo(() => (cv ? extractCvSkillList(buildCvSections(cv)).length : 0), [cv]);

  const handleUpload = async (file) => {
    const newSkills = await uploadCv(file, skills);
    const nextCv = useCvStore.getState().cv;
    if (nextCv && onUploaded) onUploaded(nextCv, newSkills);
  };

  const handleDownload = async (kind) => {
    setDownloading(kind);
    setDownloadError("");
    try {
      await (kind === "docx" ? downloadDocx() : downloadPdf());
    } catch (e) {
      console.error(e);
      setDownloadError(`Could not create the ${kind === "docx" ? "Word" : "PDF"} file: ${e?.message || "unknown error"}`);
    } finally {
      setDownloading("");
    }
  };

  const title = cv?.scratch
    ? cv.edits?.personal?.fullName || cv.sections?.personal?.fullName || "Custom CV"
    : cv?.name;

  return (
    <Card className="cv" icon="file" title="Your CV" subtitle="Upload an existing CV or build one from scratch">
      <div
        className={`drop ${drag ? "over" : ""}`}
        data-tour="cv-upload"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleUpload(e.dataTransfer.files[0]); }}
      >
        {busy ? (
          <p>Reading your CV...</p>
        ) : cv ? (
          <>
            <p><b>{title}</b></p>
            <p>
              {cv.scratch && !cv.text.trim()
                ? "Fill out your sections on the right, then download as PDF or Word."
                : skillCount > 0
                  ? `Found ${skillCount} skills in your CV.${onUploaded && cv.added > 0 ? ` ${cv.added} new skills were added to your ranking.` : ""}`
                  : "CV loaded. Review and edit the sections on the right, then download as PDF or Word."}
            </p>
          </>
        ) : (
          <>
            <p><b>Drop your CV here</b></p>
            <p>PDF, Word or text, or build one from scratch. It stays in your browser.</p>
          </>
        )}
        <div className="row center panel-buttons">
          {cv && (
            <>
              <button type="button" className="btn primary" onClick={() => handleDownload("pdf")} disabled={!!downloading}>
                <Icon name="download" />
                <span>{downloading === "pdf" ? "Preparing..." : "Download PDF"}</span>
              </button>
              <button type="button" className="btn primary" onClick={() => handleDownload("docx")} disabled={!!downloading}>
                <Icon name="download" />
                <span>{downloading === "docx" ? "Preparing..." : "Download Word"}</span>
              </button>
            </>
          )}
          <FilePick
            label={cv ? "Replace CV" : "Choose file"}
            accept=".pdf,.docx,.txt,.md"
            multiple={false}
            className={cv ? "btn" : "btn primary"}
            onFiles={(f) => handleUpload(f[0])}
          />
          {!cv && <button type="button" className="btn" onClick={createBlankCv}>Build from scratch</button>}
          {cv && <button type="button" className="btn" onClick={removeCv}>Remove</button>}
        </div>
      </div>
      {error && <p className="note warn-text">{error}</p>}
      {downloadError && <p className="note warn-text">{downloadError}</p>}
    </Card>
  );
}