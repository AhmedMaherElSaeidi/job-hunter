import { useEffect, useRef, useState } from "react";
import { CV_MARGIN_BOUNDS, DEFAULT_CV_MARGINS, resolveCvMargins } from "../../../constants/cvConstants";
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
        const nextCanvases = [];
        for (let i = 1; i <= pdf.numPages && !stop; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.6 });
          const canvas = Object.assign(document.createElement("canvas"), {
            width: viewport.width,
            height: viewport.height,
            className: "pdf-page",
          });
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          if (!stop) nextCanvases.push(canvas);
        }
        if (!stop && box.current) {
          box.current.replaceChildren(...nextCanvases);
          setStatus("");
        }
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
  const [state, setState] = useState({ forCv: null, bytes: null, failed: false });
  const hasBytes = state.bytes !== null;

  useEffect(() => {
    let stop = false;
    const delay = hasBytes ? 110 : 0;
    const timer = setTimeout(() => {
      renderCvPdf(cv)
        .then(async ({ blob }) => {
          const buf = new Uint8Array(await blob.arrayBuffer());
          if (!stop) setState({ forCv: cv, bytes: buf, failed: false });
        })
        .catch(() => !stop && setState((prev) => ({ ...prev, forCv: cv, failed: true })));
    }, delay);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [cv, hasBytes]);

  const failed = state.forCv === cv && state.failed;
  const bytes = state.bytes;

  if (failed && !bytes) return <p className="note warn-text">Could not build the PDF preview.</p>;
  if (!bytes) return <p className="note">Building preview...</p>;
  return <PdfPages bytes={bytes} errorText="Could not show the PDF preview." />;
}

const NOTES = {
  edit: "Edit your sections here. Drag them to reorder, or fold them up with the arrow. Highlighted words are the skills listed in your CV.",
  original: "The file you uploaded, unchanged.",
  preview: "This is how the downloaded PDF will look, with your edits and section order applied.",
};

const NO_SKILLS = {};

function MarginSlider({ label, value, onChange }) {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  const commit = (raw) => {
    setEditing(false);
    const num = Number(raw);
    if (!Number.isFinite(num) || raw.trim() === "") {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(CV_MARGIN_BOUNDS.max, Math.max(CV_MARGIN_BOUNDS.min, Math.round(num)));
    setDraft(String(clamped));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <div className="cv-margin-slider">
      <label>
        <span>{label}</span>
        <input
          type="range"
          min={CV_MARGIN_BOUNDS.min}
          max={CV_MARGIN_BOUNDS.max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>
      <span className="cv-margin-num">
        <input
          type="number"
          min={CV_MARGIN_BOUNDS.min}
          max={CV_MARGIN_BOUNDS.max}
          value={editing ? draft : value}
          aria-label={`${label} margin in points`}
          onFocus={() => {
            setDraft(String(value));
            setEditing(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            const num = Number(next);
            if (next.trim() !== "" && Number.isFinite(num) && num >= CV_MARGIN_BOUNDS.min && num <= CV_MARGIN_BOUNDS.max) {
              onChange(Math.round(num));
            }
          }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setEditing(false);
              setDraft(String(value));
              e.currentTarget.blur();
            }
          }}
        />
        <small>pt</small>
      </span>
    </div>
  );
}

function MarginControls({ margins, onChange }) {
  const resolved = resolveCvMargins(margins);
  const isCustom =
    resolved.x !== DEFAULT_CV_MARGINS.x ||
    resolved.top !== DEFAULT_CV_MARGINS.top ||
    resolved.bottom !== DEFAULT_CV_MARGINS.bottom;

  return (
    <div className="cv-margins" aria-label="Page margins">
      <div className="cv-margins-head">
        <span className="cv-margins-label">Page margins</span>
        {isCustom && (
          <button type="button" className="link" onClick={() => onChange({ ...DEFAULT_CV_MARGINS })}>
            Reset
          </button>
        )}
      </div>
      <div className="cv-margins-sliders">
        <MarginSlider
          label="Top"
          value={resolved.top}
          onChange={(top) => onChange({ ...resolved, top })}
        />
        <MarginSlider
          label="Bottom"
          value={resolved.bottom}
          onChange={(bottom) => onChange({ ...resolved, bottom })}
        />
        <MarginSlider
          label="Left / Right"
          value={resolved.x}
          onChange={(x) => onChange({ ...resolved, x })}
        />
      </div>
    </div>
  );
}

/** `skills` (your ranking profile) is optional. Skills listed in the CV itself are always highlighted in the edit view. */
export default function CvPreview({ skills = NO_SKILLS }) {
  const cv = useCvStore((s) => s.cv);
  const resetEdits = useCvStore((s) => s.resetEdits);
  const setMargins = useCvStore((s) => s.setMargins);
  const [tab, setTab] = useState("edit");

  if (!cv) return null;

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
      {view === "preview" && (
        <div className="panel">
          <MarginControls margins={cv.margins} onChange={setMargins} />
          <OutputPreview cv={cv} />
        </div>
      )}
    </section>
  );
}
