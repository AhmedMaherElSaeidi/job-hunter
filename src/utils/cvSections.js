import { parseCv } from "./cvParse.js";
import { sortByRecency } from "./cvRecency.js";
import {
  ADDITIONAL_PREFIX,
  CORE_SECTION,
  DEFAULT_CORE_ORDER,
  EDU_DATE_MODE,
  LINK_KEYS,
} from "../constants/cvConstants.js";

const SUMMARY_RE = /^(?:(?:professional|executive|career|personal)\s+)?(?:summary|profile|about(?:\s+me)?|objective|overview)$/i;
const EXP_RE = /\b(?:experience|employment|work\s+history|career\s+history|professional\s+background|work\s+background)\b/i;
const NON_EXP_RE = /volunteer|course|workshop|project|publication|award|activit|research|open\s*source|philosophy|objective|goal|statement/i;
const EDU_RE = /\b(?:education|academics?|academic\s+background|qualifications?)\b/i;
const INTERN_RE = /\b(?:interns?|internships?|trainee(?:ship)?s?|apprentice(?:ship)?s?)\b/i;
const SKILL_RE = /skill|technolog|tool|stack|competenc|expertise|proficiency/i;
const LANG_INT_RE = /language|interest|hobb/i;
const PROVIDER_SECTION_RE = /course|training|volunteer/i;

const CURRENT_RE = /present|current|now|ongoing/i;
const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const ROLE_RE =
  /\b(engineer|developer|programmer|architect|manager|designer|analyst|intern|trainee|fellow|apprentice|lead|director|consultant|specialist|coordinator|officer|administrator|scientist|researcher|head|vp|chief|founder|instructor|teacher|associate|assistant|executive|recruiter|strategist|technician|devops|sre|qa|tester|product|scrum|agile)\b/i;
const INST_RE =
  /\b(university|institute|college|school|academy|polytechnic|faculty|universit[eé]|hochschule)\b/i;
const DEGREE_RE =
  /\b(b\.?\s?sc?|m\.?\s?sc?|b\.?\s?a\.?|m\.?\s?a\.?|b\.?\s?eng|m\.?\s?eng|ph\.?\s?d|mba|bachelor|master|doctorate|associate|diploma|certificate|degree|computer science|engineering|information technology|informatics)\b/i;
const LOC_RE =
  /^(?:remote|hybrid|on-?site|[\p{L} .'-]+,\s*[\p{L} .'-]+(?:\s*\((?:remote|hybrid|on-?site)\))?)$/iu;
const DURATION_ONLY_RE =
  /^\(?\d+\s+(?:yrs?|years?|mos?|months?)(?:\s+\d+\s+(?:mos?|months?))?\)?$/i;
const GPA_RE = /\b(?:c?gpa|grade)\b(?:\s+of\b)?\s*[:-]?\s*([^|•·\n,;]+)/i;
const COLLEGE_RE = /\b(college|faculty|school)\b/i;
const UNI_RE = /\b(university|institute|polytechnic|academy|universit[eé]|hochschule)\b/i;
const EDU_DATE_LINE_RE = /^(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+|(?:\d{1,2}\/))?(?:19|20)\d{2}(?:\s*(?:-|–|—|to)\s*(?:(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+|(?:\d{1,2}\/))?(?:19|20)\d{2}|present|current|now|ongoing))?$/i;
const SPLIT_RE = /\s*(?:\||•|·|—|–|\s-\s)\s*/;

export const formatEducationInstitution = (e) => {
  const college = (e?.college || "").trim();
  const university = (e?.university ?? e?.institution ?? "").trim();
  return [college, university].filter(Boolean).join(" / ");
};

export const prettyDate = (d) => (d ? d.replace(/\s*[-—–]\s*|\s+to\s+/gi, " – ").trim() : "");

function parseYearMonth(token) {
  const iso = String(token || "").match(/^((?:19|20)\d{2})-(\d{2})(?:-\d{2})?$/);
  if (iso) return { year: +iso[1], month: Math.min(12, Math.max(1, +iso[2])) };
  const m = String(token || "").match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+((?:19|20)\d{2})\b/i,
  );
  if (m) return { year: +m[2], month: MONTHS[m[1].toLowerCase().slice(0, 3)] };
  const n = String(token || "").match(/\b(\d{1,2})\/((?:19|20)\d{2})\b/);
  if (n && +n[1] >= 1 && +n[1] <= 12) return { year: +n[2], month: +n[1] };
  const y = String(token || "").match(/\b((?:19|20)\d{2})\b/);
  return y ? { year: +y[1], month: null } : null;
}

export function toDateInput(token) {
  if (!token || CURRENT_RE.test(token)) return "";
  const ym = parseYearMonth(token);
  if (!ym) return "";
  return `${ym.year}-${String(ym.month || 1).padStart(2, "0")}-01`;
}

export function formatStoredMonth(iso) {
  if (!iso) return "";
  const m = String(iso).match(/^((?:19|20)\d{2})-(\d{2})(?:-\d{2})?$/);
  if (m) {
    const mon = MONTH_NAMES[+m[2] - 1];
    return mon ? `${mon} ${m[1]}` : m[1];
  }
  const ym = parseYearMonth(iso);
  if (!ym) return "";
  return ym.month ? `${MONTH_NAMES[ym.month - 1]} ${ym.year}` : String(ym.year);
}

export function parseDateRange(dateStr) {
  if (!dateStr) return { from: "", to: "", present: false };
  const parts = String(dateStr)
    .split(/\s*(?:-|–|—)\s*|\s+to\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const present = CURRENT_RE.test(parts[1]);
    return { from: toDateInput(parts[0]), to: present ? "" : toDateInput(parts[1]), present };
  }
  const single = parts[0] || "";
  if (CURRENT_RE.test(single)) return { from: "", to: "", present: true };
  return { from: toDateInput(single), to: "", present: false };
}

export function formatDateRange({ from, to, present }) {
  const f = formatStoredMonth(from);
  const t = present ? "Present" : formatStoredMonth(to);
  return [f, t].filter(Boolean).join(" – ");
}

/** "May 2024" -> "2024-05" (value of an <input type="month">). */
export function toMonthInput(token) {
  if (!token || CURRENT_RE.test(token)) return "";
  const ym = parseYearMonth(token);
  return ym?.month ? `${ym.year}-${String(ym.month).padStart(2, "0")}` : "";
}

/** Splits a stored education date into the fields each date mode edits, and guesses the mode from its shape. */
export function parseEducationDate(dateStr) {
  const s = String(dateStr || "").trim();
  const base = { ...parseDateRange(s), gradYear: "", gradMonth: "" };
  if (!s) return { ...base, dateMode: EDU_DATE_MODE.RANGE };
  const isRange =
    s.split(/\s*(?:-|–|—)\s*|\s+to\s+/i).filter(Boolean).length >= 2 || CURRENT_RE.test(s);
  const ym = parseYearMonth(s);
  if (isRange || !ym) return { ...base, dateMode: EDU_DATE_MODE.RANGE };
  if (ym.month)
    return {
      ...base,
      dateMode: EDU_DATE_MODE.MONTH_YEAR,
      gradYear: String(ym.year),
      gradMonth: toMonthInput(s),
    };
  return { ...base, dateMode: EDU_DATE_MODE.YEAR, gradYear: String(ym.year) };
}

/** Builds the education date text for the chosen mode: "2024", "May 2024" or "Sep 2021 – Jun 2025". */
export function formatEducationDate({ dateMode, gradYear, gradMonth, from, to, present }) {
  if (dateMode === EDU_DATE_MODE.YEAR) {
    const y = String(gradYear || "").trim();
    return /^(?:19|20)\d{2}$/.test(y) ? y : "";
  }
  if (dateMode === EDU_DATE_MODE.MONTH_YEAR) return formatStoredMonth(gradMonth);
  return formatDateRange({ from, to, present });
}

export function calcDuration(date) {
  if (!date) return "";
  const parts = date.split(/\s*(?:-|–|—)\s*|\s+to\s+/i);
  if (parts.length < 2) return "";
  const start = parseYearMonth(parts[0]);
  if (!start) return "";
  const now = new Date();
  const end = CURRENT_RE.test(parts[1])
    ? { year: now.getFullYear(), month: now.getMonth() + 1 }
    : parseYearMonth(parts[1]);
  if (!end) return "";

  if (start.month && end.month) {
    const total = (end.year - start.year) * 12 + (end.month - start.month) + 1;
    if (total <= 0) return "";
    const yrs = Math.floor(total / 12);
    const mos = total % 12;
    const chunks = [];
    if (yrs > 0) chunks.push(`${yrs} yr${yrs > 1 ? "s" : ""}`);
    if (mos > 0) chunks.push(`${mos} mo${mos > 1 ? "s" : ""}`);
    return chunks.join(" ");
  }

  const yrs = end.year - start.year;
  return yrs > 0 ? `${yrs} yr${yrs > 1 ? "s" : ""}` : "";
}

const isLocationLike = (s) =>
  Boolean(s) && s.length <= 50 && !/\.$/.test(s) && LOC_RE.test(s.trim());
const splitSegments = (s) =>
  s
    .split(SPLIT_RE)
    .map((x) => x.trim())
    .filter(Boolean);

function splitTitleAt(s) {
  const m = s.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  return m ? [m[1].trim(), m[2].trim()] : null;
}

export function parseExperienceEntry(entry) {
  const bullets = entry.lines.filter((l) => l.type === "li").map((l) => l.text);
  const rawNotes = entry.lines.filter((l) => l.type === "ln").map((l) => l.text);
  let jobTitle = "";
  let company = "";
  let location = "";
  const notes = [];

  const titleParts = splitSegments(entry.title || "").filter((x) => !DURATION_ONLY_RE.test(x));
  if (titleParts.length >= 2) {
    const [p0, p1, ...rest] = titleParts;
    if (!ROLE_RE.test(p0) && ROLE_RE.test(p1)) {
      company = p0;
      jobTitle = p1;
    } else {
      jobTitle = p0;
      if (isLocationLike(p1) && rest.length === 0) location = p1;
      else company = p1;
    }
    for (const r of rest) {
      if (!location && isLocationLike(r)) location = r;
      else notes.push(r);
    }
  } else if (entry.title) {
    const atParts = splitTitleAt(entry.title);
    if (atParts) {
      jobTitle = atParts[0];
      company = atParts[1];
    } else {
      jobTitle = entry.title.trim();
    }
  }

  for (const line of rawNotes) {
    const segs = splitSegments(line).filter((x) => !DURATION_ONLY_RE.test(x));
    if (!segs.length) continue;
    if (segs.length >= 2) {
      const unused = [];
      for (const seg of segs) {
        if (!location && isLocationLike(seg)) location = seg;
        else if (!company && seg.length <= 60) company = seg;
        else if (!jobTitle && ROLE_RE.test(seg)) jobTitle = seg;
        else unused.push(seg);
      }
      if (unused.length) notes.push(unused.join(" · "));
    } else if (!location && isLocationLike(line)) {
      location = line.trim();
    } else if (!company && line.length <= 65 && !/[.!?]$/.test(line)) {
      if (!ROLE_RE.test(jobTitle) && ROLE_RE.test(line)) {
        company = jobTitle;
        jobTitle = line.trim();
      } else {
        company = line.trim();
      }
    } else {
      notes.push(line);
    }
  }

  return {
    jobTitle: jobTitle || company || "Experience",
    company: jobTitle ? company : "",
    location,
    date: prettyDate(entry.date),
    duration: calcDuration(entry.date),
    bullets,
    notes,
  };
}

export function parseEducationEntry(entry) {
  const bullets = entry.lines.filter((l) => l.type === "li").map((l) => l.text);
  const rawNotes = entry.lines.filter((l) => l.type === "ln").map((l) => l.text);
  let degree = "";
  let university = "";
  let college = "";
  let location = "";
  let gpa = "";
  let date = prettyDate(entry.date);
  const details = [];

  const absorbGpa = (text) => {
    const m = text.match(GPA_RE);
    if (!m) return text;
    if (!gpa) gpa = m[1].trim().replace(/\)+$/, "").trim();
    return text
      .replace(m[0], "")
      .replace(/^[\s|,•·–—-]+|[\s|,•·–—-]+$/g, "")
      .trim();
  };

  const assignInstitution = (clean) => {
    if (clean.includes("/")) {
      const parts = clean.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        if (!college) college = parts[0];
        if (!university) university = parts.slice(1).join(" / ");
        return;
      }
    }
    if (COLLEGE_RE.test(clean) && !UNI_RE.test(clean)) {
      if (!college) college = clean;
      else if (!university) university = clean;
      return;
    }
    if (!university) university = clean;
    else if (!college) college = clean;
  };

  const assignSegment = (seg) => {
    const clean = absorbGpa(seg);
    if (!clean) return;
    if (!date && EDU_DATE_LINE_RE.test(clean)) {
      date = prettyDate(clean);
      return;
    }
    if (INST_RE.test(clean) && (!university || !college)) {
      assignInstitution(clean);
      return;
    }
    if (!degree && DEGREE_RE.test(clean)) {
      degree = clean;
      return;
    }
    if (!location && isLocationLike(clean)) {
      location = clean;
      return;
    }
    if (!degree) {
      degree = clean;
      return;
    }
    if ((!university || !college) && clean.length <= 75 && !/[.!?]$/.test(clean)) {
      assignInstitution(clean);
      return;
    }
    details.push(clean);
  };

  for (const seg of splitSegments(entry.title || "")) assignSegment(seg);
  for (const line of rawNotes) {
    const segs = splitSegments(line);
    if (segs.length >= 2) segs.forEach(assignSegment);
    else assignSegment(line);
  }
  for (const b of bullets) {
    const clean = absorbGpa(b);
    if (clean) details.push(clean);
  }

  if (!degree && (university || college)) {
    degree = university || college;
    university = "";
    college = "";
  }

  return {
    degree: degree || "Education",
    university,
    college,
    institution: formatEducationInstitution({ university, college }),
    location,
    date,
    gpa,
    details,
  };
}

export const formatUrlDisplay = (v) =>
  v.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").replace(/\/$/, "");
export const normalizeUrl = (v) =>
  /^https?:/i.test(v) ? v : /^\/\//.test(v) ? `https:${v}` : `https://${v}`;

const PREFIXED_URL_RE =
  /(?:https?:\/\/[^\s,;|•·)]+|www\.[^\s,;|•·)]+|(?<![@\w.-])(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|behance\.net|dribbble\.com|medium\.com|kaggle\.com|codepen\.io|vercel\.app|netlify\.app|pages\.dev|github\.io|gitlab\.io|herokuapp\.com|onrender\.com|fly\.dev|notion\.site|linktr\.ee|figma\.com|stackoverflow\.com|dev\.to|hashnode\.dev|substack\.com|twitter\.com|x\.com|youtube\.com|youtu\.be)[^\s,;|•·)]*)/gi;
const BARE_URL_RE =
  /(?<![@\w.-])(?!(?:asp|vb|ado)\.net\b(?!\/)|socket\.io\b(?!\/))(?:[A-Za-z0-9-]+\.)+(?:com|org|net|io|dev|me|app|ai|co|tech|xyz|site|online|info|edu|gov)(?:\/[^\s,;|•·)]*)?/g;
export const cleanUrlToken = (u) => u.replace(/[),.;:]+$/, "").trim();
export function findUrlMatches(text) {
  const s = String(text || "");
  const out = [];
  for (const re of [PREFIXED_URL_RE, BARE_URL_RE]) {
    re.lastIndex = 0;
    for (const m of s.matchAll(re)) {
      if (out.some((x) => m.index >= x.index && m.index < x.index + x[0].length)) continue;
      if (cleanUrlToken(m[0])) out.push(m);
    }
  }
  return out.sort((a, b) => a.index - b.index);
}
export const isUrlLike = (v) => findUrlMatches(v).length > 0;

const EXTRA_PLATFORMS = [
  [/gitlab\.com/i, "GitLab"],
  [/bitbucket\.org/i, "Bitbucket"],
  [/behance\.net/i, "Behance"],
  [/dribbble\.com/i, "Dribbble"],
  [/medium\.com/i, "Medium"],
  [/kaggle\.com/i, "Kaggle"],
  [/codepen\.io/i, "CodePen"],
  [/figma\.com/i, "Figma"],
  [/stackoverflow\.com/i, "Stack Overflow"],
  [/dev\.to/i, "Dev.to"],
  [/hashnode\.dev/i, "Hashnode"],
  [/substack\.com/i, "Substack"],
  [/twitter\.com|x\.com/i, "X / Twitter"],
  [/youtube\.com|youtu\.be/i, "YouTube"],
  [/linktr\.ee/i, "Linktree"],
  [/notion\.site/i, "Notion"],
];

export function linkLabelFor(url, rawLabel = "") {
  if (/linkedin/i.test(url)) return "LinkedIn";
  if (/github\.com/i.test(url)) return "GitHub";
  const plat = EXTRA_PLATFORMS.find(([re]) => re.test(url));
  if (plat) return plat[1];
  const lbl = (rawLabel || "").trim();
  if (lbl && !/^(url|link|links)$/i.test(lbl)) {
    if (/portfolio|website|web|site|homepage|personal/i.test(lbl)) return "Portfolio";
    return lbl.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Portfolio";
}

const LINK_LINE_PREFIX_RE =
  /^(?:urls?|links?|live\s*(?:demo|site|app)?|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|website|portfolio(?:\s*url)?|project\s*(?:url|link)|deployed(?:\s+(?:at|on))?|view(?:\s+project)?|visit)\s*[:-]\s*/i;

export function extractEntryLinks(entry) {
  const explicit = Array.isArray(entry.links) ? entry.links.filter(Boolean) : [];
  const found = [...explicit];
  const seen = new Set(explicit.map((u) => formatUrlDisplay(u).toLowerCase()));

  const addUrl = (raw) => {
    const url = cleanUrlToken(raw);
    if (!url) return;
    const key = formatUrlDisplay(url).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(url);
    }
  };

  let title = entry.title || "";
  const titleMatches = findUrlMatches(title);
  if (titleMatches.length) {
    for (const m of titleMatches) {
      addUrl(m[0]);
      title = title.replace(m[0], "");
    }
    title = title
      .replace(/\(\s*\)/g, "")
      .replace(
        /\s*[|•·—–-]\s*(?:urls?|links?|live\s*(?:demo|site)?|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|website|portfolio)\s*$/i,
        "",
      )
      .replace(/^(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|link|url)\s*[:-]\s*$/i, "")
      .replace(/[\s|•·—–-]+$/g, "")
      .replace(/^[\s|•·—–-]+/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  const lines = [];
  for (const l of entry.lines || []) {
    const raw = (l.text || "").trim();
    if (!raw) continue;
    const withoutPrefix = raw.replace(LINK_LINE_PREFIX_RE, "").trim();
    const matches = findUrlMatches(withoutPrefix);
    let residual = withoutPrefix;
    for (const m of matches) residual = residual.replace(m[0], "");
    residual = residual
      .replace(
        /\b(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|link|url)\b/gi,
        "",
      )
      .replace(/[\s|•·,;/()–—-]+/g, "")
      .trim();
    if (matches.length > 0 && residual.length === 0) {
      matches.forEach((m) => addUrl(m[0]));
    } else {
      lines.push(l);
    }
  }

  return { title, links: found, lines };
}

const cleanList = (list) => [
  ...new Set((list || []).map((v) => String(v || "").trim()).filter(Boolean)),
];

/**
 * Personal info shape: several emails and phones, three links (each can be printed as the URL or as clickable text).
 * Also upgrades CVs saved with the old single email/phone/extra shape.
 */
export function normalizePersonal(p = {}) {
  const extra = Array.isArray(p.extra) ? p.extra : [];
  const fromExtra = (re) => extra.filter((e) => re.test(e.label || "")).map((e) => e.value);
  const linkDisplay = {};
  for (const key of LINK_KEYS)
    linkDisplay[key] = { asText: false, label: "", ...(p.linkDisplay?.[key] || {}) };
  return {
    fullName: p.fullName || "",
    title: p.title || "",
    location: p.location || "",
    emails: cleanList(Array.isArray(p.emails) ? p.emails : [p.email, ...fromExtra(/^e-?mail$/i)]),
    phones: cleanList(Array.isArray(p.phones) ? p.phones : [p.phone, ...fromExtra(/^phone$/i)]),
    linkedin: p.linkedin || "",
    github: p.github || "",
    portfolio: p.portfolio || "",
    linkDisplay,
  };
}

export const emptyPersonal = () => normalizePersonal({});

function extractPersonal(header) {
  const pick = (kind) => header.contacts.filter((c) => c.kind === kind).map((c) => c.value);
  let linkedin = "";
  let github = "";
  let portfolio = "";
  const linkDisplay = {};
  for (const c of header.contacts.filter((x) => x.kind === "link")) {
    const val = c.value;
    const applyDisplay = (key) => {
      if (c.asText) linkDisplay[key] = { asText: true, label: "" };
    };
    if (/linkedin/i.test(val) && !linkedin) {
      linkedin = val;
      applyDisplay("linkedin");
    } else if (/github\.com/i.test(val) && !github) {
      github = val;
      applyDisplay("github");
    } else if (linkLabelFor(val, c.label) === "Portfolio" && !portfolio) {
      portfolio = val;
      applyDisplay("portfolio");
    }
  }
  return normalizePersonal({
    fullName: header.name || "",
    title: header.headline || "",
    emails: pick("mail"),
    phones: pick("phone"),
    location: pick("text")[0] || "",
    linkedin,
    github,
    portfolio,
    linkDisplay,
  });
}

const CERT_DATE_RE =
  /\b(?:\d{1,2}[/.]\d{1,2}[/.](?:19|20)\d{2}|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+|\d{1,2}\/)?(?:19|20)\d{2})\b/i;

export function parseCertificates(section) {
  if (section.kind === "certificates") return section.items || [];
  const items = [];
  const parseLine = (raw, fallbackDate = "", extraLines = []) => {
    let text = String(raw || "").trim();
    if (!text) return;
    let issueDate = fallbackDate ? formatStoredMonth(fallbackDate) || prettyDate(fallbackDate) : "";
    if (!issueDate) {
      const dm = text.match(CERT_DATE_RE);
      if (dm) {
        issueDate = dm[0].trim();
        text = text
          .replace(dm[0], "")
          .replace(/\(\s*\)/g, "")
          .replace(/^[\s|,•·—–-]+|[\s|,•·—–-]+$/g, "")
          .trim();
      }
    }
    const segs = splitSegments(text);
    let name = segs[0] || text;
    let provider = segs.slice(1).join(" · ");
    if (!provider) {
      const byMatch = name.match(/^(.+?)\s+(?:by|from)\s+(.+)$/i);
      if (byMatch) {
        name = byMatch[1].trim();
        provider = byMatch[2].trim();
      }
    }
    if (!provider && extraLines.length) provider = extraLines.join(" · ");
    if (name || provider || issueDate) items.push({ name, issueDate, provider });
  };

  for (const e of section.entries || []) {
    if (e.title) {
      parseLine(
        e.title,
        e.date,
        e.lines.map((l) => l.text),
      );
    } else {
      for (const l of e.lines || []) parseLine(l.text, e.date);
    }
  }
  return items;
}

export function parseLanguages(section) {
  if (section.kind === "languages") return section.items || [];
  const items = [];
  const parseItem = (raw) => {
    const t = String(raw || "").trim();
    if (!t) return;
    const paren = t.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (paren) {
      items.push({ language: paren[1].trim(), level: paren[2].trim() });
      return;
    }
    const sep = t.match(/^(.+?)\s*(?:-|–|—|:)\s*(.+)$/);
    if (sep) {
      items.push({ language: sep[1].trim(), level: sep[2].trim() });
      return;
    }
    items.push({ language: t, level: "" });
  };

  for (const g of section.groups || []) {
    if (g.label && g.items.length === 1 && !/^(?:languages?|spoken|written)$/i.test(g.label)) {
      items.push({ language: g.label.trim(), level: g.items[0].trim() });
    } else {
      for (const it of g.items || []) parseItem(it);
    }
  }
  for (const e of section.entries || []) {
    if (e.title) parseItem(e.title);
    for (const l of e.lines || []) parseItem(l.text);
  }
  return items;
}

export const formatLanguagesLine = (section) =>
  parseLanguages(section)
    .map((l) => (l.level ? `${l.language} (${l.level})` : l.language))
    .filter(Boolean)
    .join(", ");

export function createBlankSections() {
  return {
    personal: emptyPersonal(),
    summary: { paragraphs: [] },
    skills: { groups: [] },
    experience: [],
    internships: [],
    education: [],
    additional: [
      { id: "projects", title: "Projects", kind: "entries", entries: [] },
      { id: "certifications", title: "Certifications", kind: "certificates", items: [] },
      { id: "languages", title: "Languages", kind: "languages", items: [] },
    ],
  };
}

export function sectionsToText(s) {
  const parts = [];
  const p = s.personal || {};
  if (p.fullName) parts.push(p.fullName);
  if (p.title) parts.push(p.title);
  const contacts = [
    p.location,
    ...(p.phones || []),
    ...(p.emails || []),
    p.linkedin,
    p.github,
    p.portfolio,
  ].filter(Boolean);
  if (contacts.length) parts.push(contacts.join(" | "));
  if (s.summary?.paragraphs?.length) parts.push("Summary\n" + s.summary.paragraphs.join("\n\n"));
  if (s.experience?.length) {
    parts.push(
      "Experience\n" +
        s.experience
          .map((e) =>
            [
              [e.jobTitle, e.company, e.location, e.date].filter(Boolean).join(" | "),
              ...(e.bullets || []),
            ].join("\n"),
          )
          .join("\n\n"),
    );
  }
  if (s.internships?.length) {
    parts.push(
      "Internships\n" +
        s.internships
          .map((e) =>
            [
              [e.jobTitle, e.company, e.location, e.date].filter(Boolean).join(" | "),
              ...(e.bullets || []),
            ].join("\n"),
          )
          .join("\n\n"),
    );
  }
  if (s.education?.length) {
    parts.push(
      "Education\n" +
        s.education
          .map((e) =>
            [
              [e.degree, e.institution, e.location, e.date, e.gpa].filter(Boolean).join(" | "),
              ...(e.details || []),
            ].join("\n"),
          )
          .join("\n\n"),
    );
  }
  if (s.skills?.groups?.length) {
    parts.push(
      "Skills\n" +
        s.skills.groups
          .map((g) => (g.label ? `${g.label}: ${g.items.join(", ")}` : g.items.join(", ")))
          .join("\n"),
    );
  }
  for (const sec of s.additional || []) {
    if (sec.kind === "languages" && parseLanguages(sec).length) {
      parts.push(`${sec.title}\n` + formatLanguagesLine(sec));
    } else if (sec.kind === "certificates" || /certif/i.test(sec.title || "")) {
      const certs = parseCertificates(sec);
      if (certs.length)
        parts.push(
          `${sec.title}\n` +
            certs
              .map((c) => [c.name, c.provider, c.issueDate].filter(Boolean).join(" | "))
              .join("\n"),
        );
    } else if (sec.kind === "chips" && sec.groups?.length) {
      parts.push(`${sec.title}\n` + sec.groups.map((g) => g.items.join(", ")).join("\n"));
    } else if (sec.kind === "text" && sec.paragraphs?.length) {
      parts.push(`${sec.title}\n` + sec.paragraphs.join("\n"));
    } else if (sec.entries?.length) {
      parts.push(
        `${sec.title}\n` +
          sec.entries
            .map((e) =>
              [e.title, e.provider, e.date, ...(e.links || []), ...(e.lines || []).map((l) => l.text)]
                .filter(Boolean)
                .join("\n"),
            )
            .join("\n\n"),
      );
    }
  }
  return parts.join("\n\n");
}

export const additionalKey = (section, index) =>
  `${ADDITIONAL_PREFIX}${section.id ?? `${section.title}-${index}`}`;

/** Saved drag order (or uploaded CV order) merged with the sections that exist now: unknown keys dropped, new sections appended. */
export function resolveSectionOrder(saved, additional = [], fallbackOrder = null) {
  const valid = [...DEFAULT_CORE_ORDER, ...additional.map(additionalKey)];
  const source = Array.isArray(saved) && saved.length > 0 ? saved : fallbackOrder;
  const kept = (Array.isArray(source) ? source : []).filter(
    (k, i, all) => valid.includes(k) && all.indexOf(k) === i,
  );
  return [...kept, ...valid.filter((k) => !kept.includes(k))];
}

function parseSections(cv, edits) {
  const parsed = parseCv(cv.lines ?? cv.text);

  const personal = edits.personal ?? extractPersonal(parsed.header);

  const summarySections = parsed.sections.filter((s) => SUMMARY_RE.test(s.title));
  const summary = edits.summary ?? {
    paragraphs: summarySections.flatMap(
      (s) => s.paragraphs || s.entries?.flatMap((e) => e.lines.map((l) => l.text)) || [],
    ),
  };

  const skillSections = parsed.sections.filter(
    (s) => SKILL_RE.test(s.title) && !LANG_INT_RE.test(s.title),
  );
  const skills = edits.skills ?? {
    groups: skillSections
      .flatMap((s) =>
        s.groups?.length
          ? s.groups
          : s.entries
            ? [
                {
                  label: s.title === "Skills" ? "" : s.title,
                  items: s.entries
                    .flatMap((e) => [e.title, ...e.lines.map((l) => l.text)])
                    .filter(Boolean),
                },
              ]
            : [],
      )
      .filter((g) => g.items.length > 0),
  };

  // Internships use the exact same entry template as work experience. Ordered newest `to` date first by default.
  const internSections = parsed.sections.filter((s) => s.kind !== "text" && s.kind !== "chips" && INTERN_RE.test(s.title));
  const internships =
    edits.internships ??
    sortByRecency(
      internSections.flatMap((s) => (s.entries || []).map(parseExperienceEntry)),
      (e) => e.date,
    );

  const expSections = parsed.sections.filter(
    (s) => s.kind !== "text" && s.kind !== "chips" && EXP_RE.test(s.title) && !NON_EXP_RE.test(s.title) && !internSections.includes(s),
  );
  const experience =
    edits.experience ??
    sortByRecency(
      expSections.flatMap((s) => (s.entries || []).map(parseExperienceEntry)),
      (e) => e.date,
    );

  const eduSections = parsed.sections.filter(
    (s) => s.kind !== "text" && s.kind !== "chips" && EDU_RE.test(s.title) && !NON_EXP_RE.test(s.title),
  );
  const education =
    edits.education ??
    sortByRecency(
      eduSections.flatMap((s) => (s.entries || []).map(parseEducationEntry)),
      (e) => e.date,
    );

  const summarySet = new Set(summarySections);
  const skillSet = new Set(skillSections);
  const internSet = new Set(internSections);
  const expSet = new Set(expSections);
  const eduSet = new Set(eduSections);

  const hydrateEntryProvider = (section) => {
    if (section.kind !== "entries" || section.custom || !PROVIDER_SECTION_RE.test(section.title || "")) {
      return section;
    }
    return {
      ...section,
      entries: (section.entries || []).map((entry) => {
        if (entry.provider || !entry.lines?.length) return entry;
        const first = entry.lines[0];
        const text = (first.text || "").trim();
        if (first.type === "ln" && text && !LINK_LINE_PREFIX_RE.test(text) && !isUrlLike(text)) {
          return { ...entry, provider: text, lines: entry.lines.slice(1) };
        }
        return entry;
      }),
    };
  };

  const TECH_HINT_RE =
    /\b(?:react(?:\.js)?|next\.?js|vue|angular|svelte|node(?:\.js)?|express|nest\.?js|python|django|flask|fastapi|java|spring|c#|c\+\+|\.net|go|golang|rust|php|laravel|ruby|rails|typescript|javascript|html5?|css3?|scss|sass|tailwind|bootstrap|sql|mysql|postgres(?:ql)?|mongodb|redis|sqlite|graphql|rest|docker|kubernetes|aws|azure|gcp|firebase|supabase|git|linux|flutter|kotlin|swift|pytorch|tensorflow|opencv|pandas|numpy|scikit-learn|langchain|openai|llm|ci\/cd|vite|webpack|prisma|sequelize|mongoose)\b/i;

  const CLIENT_HINT_RE =
    /\b(?:inc\.?|ltd\.?|llc|corp\.?|co\.?|company|client|freelance|personal|university|college|institute|agency|studio|bank|hospital|ministry|org|foundation|group|solutions|systems)\b/i;

  const looksLikeTechList = (text) => {
    const s = String(text || "").trim();
    if (!s) return false;
    if (/,/.test(s)) return true;
    if (TECH_HINT_RE.test(s) && !CLIENT_HINT_RE.test(s)) return true;
    return false;
  };

  const isTechContinuationLine = (currentHeading, line) => {
    if (!line || line.type !== "ln") return false;
    const text = (line.text || "").trim();
    if (!text || LINK_LINE_PREFIX_RE.test(text) || isUrlLike(text)) return false;
    if (!/\s+[—–-]\s+/.test(currentHeading) && !/[,—–-]$/.test(currentHeading.trim())) return false;
    if (/[,—–-]$/.test(currentHeading.trim())) return true;
    if (/[.!?]$/.test(text) && !/\.(?:js|ts|net|io)$/i.test(text)) return false;
    return looksLikeTechList(text);
  };

  const parseProjectHeading = (raw) => {
    const parts = String(raw || "")
      .split(/\s+[—–]\s+|\s+-\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) return { title: "", client: "", tech: [] };
    let head = parts[0];
    let client = "";
    let techParts = [];

    const paren = head.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (paren && !/^(?:19|20)\d{2}$/.test(paren[2].trim())) {
      head = paren[1].trim();
      client = paren[2].trim();
      techParts = parts.slice(1);
    } else if (parts.length >= 3) {
      client = parts[1];
      techParts = parts.slice(2);
    } else if (parts.length === 2) {
      if (looksLikeTechList(parts[1])) techParts = [parts[1]];
      else client = parts[1];
    }

    const tech = techParts
      .join(", ")
      .split(/\s*,\s*/)
      .map((t) => t.trim())
      .filter(Boolean);
    return { title: head, client, tech };
  };

  const hydrateProjectEntries = (section) => {
    if (section.kind !== "entries" || section.custom || !/project/i.test(section.title || "")) {
      return section;
    }
    return {
      ...section,
      entries: (section.entries || []).map((entry) => {
        if (entry.client !== undefined || entry.tech !== undefined) return entry;
        const { title, links, lines } = extractEntryLinks(entry);
        let fullTitle = title;
        let restLines = lines;
        while (restLines.length && isTechContinuationLine(fullTitle, restLines[0])) {
          const nextText = restLines[0].text.trim();
          fullTitle = /[,—–-]$/.test(fullTitle.trim()) ? `${fullTitle} ${nextText}` : `${fullTitle}, ${nextText}`;
          restLines = restLines.slice(1);
        }
        const parsedHead = parseProjectHeading(fullTitle);
        return {
          ...entry,
          title: parsedHead.title,
          client: parsedHead.client,
          tech: parsedHead.tech,
          ...(links.length ? { links } : {}),
          lines: restLines,
        };
      }),
    };
  };

  const parsedAdditional = [];
  const uploadedOrder = [];
  for (const s of parsed.sections) {
    let key;
    if (summarySet.has(s)) key = CORE_SECTION.SUMMARY;
    else if (skillSet.has(s)) key = CORE_SECTION.SKILLS;
    else if (internSet.has(s)) key = CORE_SECTION.INTERNSHIPS;
    else if (expSet.has(s)) key = CORE_SECTION.EXPERIENCE;
    else if (eduSet.has(s)) key = CORE_SECTION.EDUCATION;
    else {
      const sec = hydrateProjectEntries(hydrateEntryProvider({ id: `${s.title}-${parsedAdditional.length}`, ...s }));
      parsedAdditional.push(sec);
      key = additionalKey(sec, parsedAdditional.length - 1);
    }
    if (!uploadedOrder.includes(key)) uploadedOrder.push(key);
  }

  const additional = edits.additional ?? parsedAdditional;

  return { personal, summary, skills, experience, internships, education, additional, uploadedOrder };
}

export function buildCvSections(cv) {
  const edits = cv.edits || {};
  const { uploadedOrder, ...sections } =
    (cv.scratch || (!cv.lines && !cv.text)) && cv.sections
      ? {
          personal: edits.personal ?? cv.sections.personal,
          summary: edits.summary ?? cv.sections.summary,
          skills: edits.skills ?? cv.sections.skills,
          experience: edits.experience ?? cv.sections.experience,
          internships: edits.internships ?? cv.sections.internships ?? [],
          education: edits.education ?? cv.sections.education,
          additional: edits.additional ?? cv.sections.additional,
        }
      : parseSections(cv, edits);

  return {
    ...sections,
    personal: normalizePersonal(sections.personal),
    order: resolveSectionOrder(cv.order, sections.additional, uploadedOrder),
    sectionTitles: cv.sectionTitles || {},
  };
}

export const hasPersonalData = (p) =>
  Boolean(
    p.fullName ||
    p.title ||
    p.location ||
    p.emails?.length ||
    p.phones?.length ||
    p.linkedin ||
    p.github ||
    p.portfolio,
  );

/** Skill names listed in the CV itself: the Skills section plus any list-style section such as Technologies or Tools. */
export function extractCvSkillList(sections) {
  const raw = [
    ...(sections.skills?.groups || []).flatMap((g) => g.items || []),
    ...(sections.additional || [])
      .filter((s) => s.kind === "chips")
      .flatMap((s) => (s.groups || []).flatMap((g) => g.items || [])),
    ...(sections.additional || [])
      .flatMap((s) => (s.entries || []).flatMap((e) => e.tech || [])),
  ];
  const seen = new Set();
  const list = [];
  for (const item of raw) {
    const name = String(item)
      .replace(/\([^)]*\)/g, "")
      .replace(/^[\s•*\-–—:;,]+|[\s•*\-–—:;,.]+$/g, "")
      .replace(/\s+/g, " ");
    const key = name.toLowerCase();
    if (
      name.length < 2 ||
      name.length > 40 ||
      name.split(" ").length > 4 ||
      /^[\d\W]+$/.test(name) ||
      /^\d+\+?\s*(years?|yrs?|months?)\b/i.test(name) ||
      seen.has(key)
    )
      continue;
    seen.add(key);
    list.push(name);
  }
  return list;
}

/** The same skills as a lookup { "react": 1, ... } (lowercase). "HTML/CSS" also yields "html" and "css". */
export function extractCvSkills(sections) {
  const skills = {};
  for (const name of extractCvSkillList(sections)) {
    skills[name.toLowerCase()] = 1;
    const parts = name.split("/").map((p) => p.trim());
    if (parts.length > 1 && parts.every((p) => p.length >= 3))
      parts.forEach((p) => {
        skills[p.toLowerCase()] = 1;
      });
  }
  return skills;
}

export const hasSkillsData = (sk) => Boolean(sk?.groups?.some((g) => g.items?.length > 0));

/** Builds an export filename like "Ahmed Maher_CV.pdf" while stripping illegal filename characters. */
export function formatCvFilename(sections, originalName = "", ext = "pdf") {
  const raw = sections.personal?.fullName || originalName.replace(/\.[^.]+$/, "");
  const clean = String(raw || "")
    .replace(/[\\/:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(?:[_\s-]+cv)+$/i, "")
    .trim();
  return `${clean ? `${clean}_CV` : "CV"}.${ext}`;
}
