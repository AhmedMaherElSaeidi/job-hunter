import { termPattern } from "../utils/termMatch";
import { downloadBlob } from "../utils/download";
import { extractPdfData } from "../utils/pdfLines";
import { htmlToLines } from "../utils/docxLines";
import { buildCvSections, createBlankSections, emptyPersonal, extractCvSkills, sectionsToText } from "../utils/cvSections";
import { buildCvPdf, cvPdfFilename } from "../utils/cvPdf";
import { buildCvDocxBlob, cvDocxFilename } from "../utils/cvDocx";

const MAX_ORIGINAL_BYTES = 4_000_000;

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

const asLines = (text) =>
  text
    .replace(/\r/g, "")
    .split("\n")
    .map((t) => ({ t: t.replace(/\s+/g, " ").trim(), size: 0, x: 0 }));

/** Loads pdf.js and points it at its worker through Vite's ?url import, so no custom vite.config plugin is needed. */
export async function loadPdfJs() {
  const [pdfjs, { default: workerSrc }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  return pdfjs;
}

export const findTerms = (text, terms) => terms.filter((t) => termPattern(t).test(text || ""));

/** Reads a CV file (PDF, DOCX, or text) in the browser. */
export async function readCvFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "pdf") {
    const pdf = await (await loadPdfJs()).getDocument({ data: await file.arrayBuffer() }).promise;
    const { lines, margins } = await extractPdfData(pdf);
    return {
      text: lines.map((l) => l.t).join("\n"),
      lines,
      margins,
      dataUrl: file.size <= MAX_ORIGINAL_BYTES ? await toDataUrl(file) : undefined,
    };
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    const html = (await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value;
    const lines = htmlToLines(html);
    return { text: lines.map((l) => l.t).join("\n"), lines, html };
  }
  const text = await file.text();
  return { text, lines: asLines(text) };
}

/** Validates, reads, and parses a CV file, returning { cv, newSkills }. */
export async function processCvUpload(file, existingSkills = {}) {
  const { text, lines, html, dataUrl, margins } = await readCvFile(file);
  if (!text.trim()) {
    throw new Error("No text found in this file. If it is a scan, export it as a text PDF first.");
  }
  const sections = buildCvSections({ text, lines });
  const newSkills = Object.keys(extractCvSkills(sections)).filter((k) => !(k in existingSkills));
  const cv = {
    name: file.name,
    text,
    lines,
    html,
    dataUrl,
    ...(margins ? { margins } : {}),
    added: newSkills.length,
    sections,
  };
  return { cv, newSkills };
}

export function createBlankCv() {
  return { name: "Custom CV", text: "", scratch: true, added: 0, sections: createBlankSections() };
}

const EMPTY_CORE = {
  personal: emptyPersonal(),
  summary: { paragraphs: [] },
  experience: [],
  internships: [],
  education: [],
  skills: { groups: [] },
};

export function applySectionUpdate(cv, key, value) {
  const currentSections = buildCvSections(cv);
  const removed = (cv.edits?.removed || []).filter((k) => k !== key);
  const nextEdits = { ...(cv.edits || {}), [key]: value, removed };
  const nextSections = { ...currentSections, [key]: value };
  const nextText = cv.scratch ? sectionsToText(nextSections) : cv.text;
  return { ...cv, text: nextText, edits: nextEdits };
}

export function applySectionRemoval(cv, key) {
  const value = EMPTY_CORE[key];
  const currentSections = buildCvSections(cv);
  const removed = [...new Set([...(cv.edits?.removed || []), key])];
  const nextEdits = { ...(cv.edits || {}), [key]: value, removed };
  const nextSections = { ...currentSections, [key]: value };
  const nextText = cv.scratch ? sectionsToText(nextSections) : cv.text;
  return { ...cv, text: nextText, edits: nextEdits };
}

/** Saves the drag-and-drop order of the sections. The PDF and Word files follow it. */
export const applySectionOrder = (cv, order) => ({ ...cv, order });

/** Saves a custom display title for a CV section key (core or additional). */
export function applySectionRename(cv, key, title) {
  const clean = String(title || "").trim();
  const next = { ...(cv.sectionTitles || {}) };
  if (clean) next[key] = clean;
  else delete next[key];
  return { ...cv, sectionTitles: next };
}

/** Saves page margins ({ x, y } in pt). Preview, PDF, and Word exports all use them. */
export const applyPageMargins = (cv, margins) => ({ ...cv, margins });

export function clearCvEdits(cv) {
  const rest = { ...cv };
  delete rest.edits;
  return cv.scratch ? { ...rest, text: "" } : rest;
}

/** Builds the output PDF (same file the Download button saves) without downloading it. */
export async function renderCvPdf(cv) {
  const sections = buildCvSections(cv);
  return { blob: await buildCvPdf(sections, cv?.margins), filename: cvPdfFilename(sections, cv.name) };
}

export async function exportCvPdf(cv) {
  if (!cv) return;
  const { blob, filename } = await renderCvPdf(cv);
  downloadBlob(blob, filename);
}

/** Builds the Word (.docx) version of the CV without downloading it. */
export function renderCvDocx(cv) {
  const sections = buildCvSections(cv);
  return { blob: buildCvDocxBlob(sections, cv?.margins), filename: cvDocxFilename(sections, cv.name) };
}

export async function exportCvDocx(cv) {
  if (!cv) return;
  const { blob, filename } = renderCvDocx(cv);
  downloadBlob(blob, filename);
}