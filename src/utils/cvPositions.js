import { CV_ROLE_RULES, MAX_CV_POSITIONS, PRESET_POSITIONS } from "../constants/searchConstants.js";
import { buildCvSections, sectionsToText } from "./cvSections.js";
import { termPattern } from "./termMatch.js";

const unique = (list) => {
  const seen = new Set();
  return list.filter((t) => {
    const clean = String(t || "").trim();
    const key = clean.toLowerCase();
    return clean && !seen.has(key) && seen.add(key);
  });
};

/** Job titles suggested by a CV: the titles written in it, preset titles it mentions, and roles its skills point to. */
export function cvPositions(cv) {
  if (!cv) return [];
  const sections = buildCvSections(cv);
  const text = [cv.text || "", sectionsToText(sections)].join("\n").toLowerCase();

  const explicit = [];
  if (sections.personal?.title) explicit.push(sections.personal.title);
  for (const exp of sections.experience || []) if (exp?.jobTitle) explicit.push(exp.jobTitle);

  const written = PRESET_POSITIONS.filter((p) => text.includes(p.toLowerCase()));
  const implied = CV_ROLE_RULES.filter((r) => r.any.some((k) => termPattern(k).test(text))).map((r) => r.title);
  const out = [...explicit, ...written];
  if (implied.includes("Frontend Developer") && implied.includes("Backend Developer")) out.push("Full Stack Developer");
  if (implied.length) out.push("Software Engineer");
  return unique([...out, ...implied]).slice(0, MAX_CV_POSITIONS);
}

/** The titles a search uses: the CV suggestions that are still on, then the ones the person added. */
export function effectiveTitles({ customTitles = [], cvOff = [] }, cv) {
  const off = new Set(cvOff.map((x) => x.toLowerCase()));
  return unique([...cvPositions(cv).filter((p) => !off.has(p.toLowerCase())), ...customTitles]);
}