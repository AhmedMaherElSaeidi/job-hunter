import { termPattern } from "./termMatch.js";

export const jobId = (link) => /-(\d{9,})/.exec(link || "")?.[1] || link || "";

// ---------- work type ----------
export function isRemote(j) {
  const loc = (j.location || "").toLowerCase();
  const d = (j.descriptionText || "").toLowerCase();
  const t = (j.title || "").toLowerCase();
  return (
    loc.includes("remote") ||
    /\bremote\b/.test(t) ||
    /(this is a|fully|100%|completely)\s+remote/.test(d) ||
    /(work mode|location)\s*[:-]\s*(fully\s+)?remote/.test(d) ||
    d.includes("remote-first") ||
    /remote (role|position|job|opportunity|contract)/.test(d)
  );
}
export const workTypeOf = (j) => (isRemote(j) ? "Remote" : "On-site / hybrid");

// ---------- years of experience ----------
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const WORD_YEARS_RE = /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=[\s-]*(?:\+|plus)?[\s-]*(?:years?|yrs?)\b)/gi;
const YEARS_RE = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*)?\+?\s*(?:years?|yrs?)\b/gi;

/**
 * Years of experience a posting asks for: the lower end of the biggest "N years" (or "N-M years") figure
 * that is talking about experience. "5+ years of experience, 2+ years of React" gives 5. null when it says nothing.
 */
export function yearsRequired(text) {
  const t = String(text || "").replace(WORD_YEARS_RE, (w) => NUMBER_WORDS[w.toLowerCase()]);
  let best = null;
  for (const m of t.matchAll(YEARS_RE)) {
    const years = Number(m[1]);
    const near = t.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60);
    if (years > 20 || !/experience|\bexp\b|hands-on|professional|background/i.test(near) || /founded|established|years old|anniversary/i.test(near)) continue;
    best = Math.max(best ?? 0, years);
  }
  return best;
}

// ---------- visa / relocation wording ----------
const NEG = [
  /no (visa )?sponsorship/, /not (be )?(able|eligible|offer|provide)[^.]{0,40}sponsor/,
  /(do(es)? not|don't|cannot|can't|won't|will not)[^.]{0,40}sponsor/, /without (the need for )?(visa )?sponsorship/,
  /must (already )?(have|hold)[^.]{0,40}(right to work|work permit|work authori|work visa)/,
  /sponsorship (is )?not (available|offered|provided)/, /(sponsorship|visa|transfer)[^.]{0,50}(is |are )?not possible/,
  /(valid|existing|current) (work )?(visa|permit|authori[sz]ation)/, /must be (a )?(citizen|resident|permanent resident)/,
  /relocation provided\s*:?\s*(none|no)\b/, /no relocation/,
  /(does not|do not|doesn't|don't|will not|cannot)\s+(provide|offer|include)[^.]{0,30}relocation/,
];
const NATIONALS = /uae national|emirati|emiratisation|saudi national|saudization|saudisation|saudi citizen|qatari national|qatarization|nationals? only|citizens? only/i;
const STRONG = [
  /visa sponsorship/, /sponsor(ing|ship)? (a |your |the )?(work )?visa/, /we (can |will |do |also )?sponsor/,
  /sponsorship (is )?(available|offered|provided|support)/, /blue card/, /skilled worker visa/,
  /(provide|offer|arrange|handle|support)[^.]{0,30}visa/, /visa (support|assistance|and relocation|& relocation)/,
  /(immigration|visa) (support|sponsorship|assistance)/, /work permit (support|sponsorship|provided|assistance)/,
  /employment visa/, /30% ruling/, /highly skilled migrant|kennismigrant/, /relocation and visa|visa and relocation/,
  /employment pass/, /\be-?7 visa|\bd-?10 visa/, /\biqama\b/,
];
const WEAK = [/relocation (package|support|assistance|bonus|allowance|budget|benefit)s?/, /relocation (is )?(provided|offered|available|covered)/];

function snippet(raw, pats) {
  const d = raw.replace(/\n/g, " ");
  for (const p of pats) {
    const m = new RegExp(p.source, "i").exec(d);
    if (m) return d.slice(Math.max(0, m.index - 60), m.index + m[0].length + 70).replace(/\s+/g, " ").trim();
  }
  return "";
}

/** { tier: "sponsorship" | "relocation" | "blocked" | "none", label, evidence } from the posting text. */
export function visaSignal(j) {
  const raw = j.descriptionText || "";
  const d = raw.toLowerCase();
  if (NATIONALS.test(raw)) return { tier: "blocked", label: "Nationals only", evidence: snippet(raw, [NATIONALS]) };
  if (NEG.some((p) => p.test(d))) return { tier: "blocked", label: "No sponsorship", evidence: snippet(raw, NEG) };
  const strong = STRONG.filter((p) => p.test(d));
  if (strong.length) return { tier: "sponsorship", label: "Visa sponsorship", evidence: snippet(raw, strong) };
  const weak = WEAK.filter((p) => p.test(d));
  if (weak.length) return { tier: "relocation", label: "Relocation support", evidence: snippet(raw, weak) };
  return { tier: "none", label: "", evidence: "" };
}

// ---------- CV skill score ----------
/**
 * Scores a posting from 0 to 100 against the skills found in the CV:
 *   75%  how many CV skills the posting mentions (all of them, or 10, counts as full marks)
 *   15%  the posting title contains one of the titles that were searched
 *   10%  a CV skill appears in the posting title
 * Returns { score, matched }. score is null when the CV has no skills, so the list stays unranked.
 */
export function makeScorer(skills, titles = []) {
  const list = [...new Set(skills.map((s) => s.toLowerCase()))];
  const pats = list.map((k) => [k, termPattern(k), k.length <= 2]); // 1-2 letter skills ("go", "r") only count in the title
  const goal = Math.max(1, Math.min(list.length, 10));
  const titleWords = titles.map((t) => t.toLowerCase().split(/\s+/).filter((w) => w.length > 1)).filter((w) => w.length);

  return (j) => {
    const t = (j.title || "").toLowerCase();
    const d = (j.descriptionText || "").toLowerCase();
    const matched = [];
    let inTitle = false;
    for (const [k, pat, titleOnly] of pats) {
      const inT = pat.test(t);
      if (inT || (!titleOnly && pat.test(d))) {
        matched.push(k);
        if (inT) inTitle = true;
      }
    }
    if (!list.length) return { score: null, matched };
    const base = Math.min(matched.length, goal) / goal;
    const titleFit = titleWords.some((ws) => ws.every((w) => t.includes(w))) ? 1 : 0;
    const score = Math.round(100 * Math.min(1, 0.75 * base + 0.15 * titleFit + (inTitle ? 0.1 : 0)));
    return { score, matched };
  };
}

// ---------- ranking ----------
const SEP = "\u0001";
const byBestMatch = (a, b) => (b.score ?? -1) - (a.score ?? -1) || b.matched.length - a.matched.length;

// What a posting says does not depend on the CV, so it is worked out once per job object and reused.
// (The jobs in the store keep their identity when more jobs arrive, so only new ones cost anything.)
const analysisCache = new WeakMap();
function analyse(j) {
  let a = analysisCache.get(j);
  if (!a) {
    const id = jobId(j.link);
    const text = `${j.title}|${j.companyName}|${j.location}`.toLowerCase();
    a = {
      id,
      text,
      outId: id || text,
      fields: {
        title: j.title || "",
        company: j.companyName || "",
        companyLogo: j.companyLogo || j.company_logo || j.logo || "",
        location: j.location || "",
        postedAt: j.postedAt || "",
        seniority: j.seniorityLevel || "",
        years: yearsRequired(j.descriptionText),
        employmentType: j.employmentType || "",
        link: j.link || "",
        snippet: (j.descriptionText || "").replace(/\s+/g, " ").trim().slice(0, 240),
        description: j.descriptionText || "", // the full posting text, shown in the details modal
        applicants: j.applicantsCount ?? "",
        workType: workTypeOf(j),
        visa: visaSignal(j),
      },
    };
    analysisCache.set(j, a);
  }
  return a;
}

// The score of a job for one set of skills and titles. Kept for the latest set only.
let scoreCache = { key: "", byJob: new WeakMap() };
function scoresFor(key) {
  if (scoreCache.key !== key) scoreCache = { key, byJob: new WeakMap() };
  return scoreCache.byJob;
}

/** Adds jobs one at a time, so the same logic serves the instant and the time-sliced version. */
function createRanker({ skills = [], titles = [] } = {}) {
  const score = makeScorer(skills, titles);
  const scores = scoresFor(skills.join(SEP) + SEP + SEP + titles.join(SEP));
  const seenId = new Set();
  const seenText = new Set();
  const out = [];
  return {
    add(group, j) {
      if (!j || typeof j !== "object") return;
      const a = analyse(j);
      if ((a.id && seenId.has(a.id)) || seenText.has(a.text)) return;
      if (a.id) seenId.add(a.id);
      seenText.add(a.text);
      let s = scores.get(j);
      if (!s) scores.set(j, (s = score(j)));
      out.push({ id: a.outId, group, ...a.fields, score: s.score, matched: s.matched });
    },
    finish: () => out.sort(byBestMatch),
  };
}

/** Raw runs { group: Job[] } -> one de-duplicated list, best CV match first. Runs in one go: for big lists prefer rankJobsAsync. */
export function rankJobs(raw, opts) {
  const ranker = createRanker(opts);
  for (const [group, items] of Object.entries(raw || {})) for (const j of items || []) ranker.add(group, j);
  return ranker.finish();
}

const yieldToMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

/**
 * Same result as rankJobs, but works in slices of about `budgetMs` and lets the page run in between,
 * so clicks and scrolling stay responsive however many jobs there are.
 * Resolves to null if `signal` is aborted. onProgress(done, total) is called after each slice.
 */
export async function rankJobsAsync(raw, opts, { signal, budgetMs = 12, onProgress } = {}) {
  const ranker = createRanker(opts);
  const groups = Object.entries(raw || {});
  const total = groups.reduce((n, [, items]) => n + (items?.length || 0), 0);
  let done = 0;
  let sliceStart = performance.now();
  for (const [group, items] of groups) {
    for (const j of items || []) {
      ranker.add(group, j);
      done++;
      if (performance.now() - sliceStart >= budgetMs) {
        onProgress?.(done, total);
        await yieldToMain();
        if (signal?.aborted) return null;
        sliceStart = performance.now();
      }
    }
  }
  return signal?.aborted ? null : ranker.finish();
}
