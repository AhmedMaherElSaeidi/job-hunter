import { useEffect, useRef, useState } from "react";
import { useCvStore } from "../../../hooks/useCvStore";
import { loadPdfJs, renderCvPdf } from "../../../services/cvService";
import CvBlocks from "../CvBlocks/CvBlocks";
import "./CvPreview.scss";

/** Draws every page of a PDF on canvases. Give it `dataUrl` (the uploaded file) or `bytes` (a generated PDF). */
function PdfPages({ dataUrl, bytes, errorText }) {
  const box = useRef(null);
  const [status, setStatus] = useState("Loading pages...");

  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        // pdf.js takes ownership of the buffer it is given, so always hand it a copy.
        const data = bytes ? bytes.slice() : Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
        const pdf = await (await loadPdfJs()).getDocument({ data }).promise;
        if (stop) return;
        box.current.replaceChildren();
        for (let i = 1; i <= pdf.numPages && !stop; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.6 });
          const canvas = Object.assign(document.createElement("canvas"), {
            width: viewport.width,
            height: viewport.height,
            className: "pdf-page",
          });
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          if (!stop) box.current.appendChild(canvas);
        }
        if (!stop) setStatus("");
      } catch {
        if (!stop) setStatus(errorText);
      }
    })();
    return () => { stop = true; };
  }, [dataUrl, bytes, errorText]);

  return (
    <div className="pdf-pages">
      {status && <p className="note">{status}</p>}
      <div ref={box} className="pdf-stack" />
    </div>
  );
}

/** The PDF exactly as Download PDF will produce it, using the current edits and section order. */
function OutputPreview({ cv }) {
  const [bytes, setBytes] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    setFailed(false);
    renderCvPdf(cv)
      .then(async ({ blob }) => {
        const buf = new Uint8Array(await blob.arrayBuffer());
        if (!stop) setBytes(buf);
      })
      .catch(() => !stop && setFailed(true));
    return () => { stop = true; };
  }, [cv]);

  if (failed) return <p className="note warn-text">Could not build the PDF preview.</p>;
  if (!bytes) return <p className="note">Building preview...</p>;
  return <PdfPages bytes={bytes} errorText="Could not show the PDF preview." />;
}

const NOTES = {
  edit: "Edit your sections here. Drag them to reorder, or fold them up with the arrow. Entries with dates are listed newest first. Highlighted words are the skills listed in your CV.",
  original: "The file you uploaded, unchanged.",
  preview: "This is how the downloaded PDF will look, with your edits and section order applied.",
};

const NO_SKILLS = {};

/** `skills` (your ranking profile) is optional. Skills listed in the CV itself are always highlighted in the edit view. */
export default function CvPreview({ skills = NO_SKILLS }) {
  const cv = useCvStore((s) => s.cv);
  const resetEdits = useCvStore((s) => s.resetEdits);
  const [tab, setTab] = useState("edit");

  if (!cv) return null;

  const hasOriginal = Boolean(cv.dataUrl || cv.html);
  // const tabs = [["edit", "Edit"], ...(hasOriginal ? [["original", "Original"]] : []), ["preview", "Preview"]];
  const tabs = [["edit", "Edit"], ["preview", "Preview"]];
  const view = tabs.some(([v]) => v === tab) ? tab : "edit";
  const hasEdits = Boolean(cv.edits && Object.keys(cv.edits).length > 0);

  return (
    <section className="cv-view" data-tour="cv-view">
      <div className="view-head">
        <div>
          <h3>CV Preview</h3>
          <p className="note">{NOTES[view]}</p>
        </div>
        <div className="view-actions">
          {hasEdits && view === "edit" && (
            <button type="button" className="link" onClick={resetEdits}>Reset edits</button>
          )}
          <div className="seg fill" role="radiogroup" aria-label="Preview type">
            {tabs.map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setTab(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === "edit" && <CvBlocks key={`${cv.name}-${cv.scratch ? "scratch" : cv.text?.length || 0}`} cv={cv} skills={skills} />}
      {view === "original" && cv.dataUrl && <div className="panel"><PdfPages dataUrl={cv.dataUrl} errorText="Could not show the original file. The Blocks view still works." /></div>}
      {view === "original" && cv.html && (
        <div className="doc-html" dangerouslySetInnerHTML={{ __html: cv.html.replace(/<script[\s\S]*?<\/script>/gi, "") }} />
      )}
      {view === "preview" && <div className="panel"><OutputPreview cv={cv} /></div>}
    </section>
  );
}
