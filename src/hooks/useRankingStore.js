import { create } from "zustand";
import { rankJobsAsync } from "../utils/jobScoring";

const SEP = "\u0001";
const PROGRESS_EVERY_MS = 100;

let controller = null; // the ranking in progress
let latest = null; // what was last asked for: { raw, skillsKey, titlesKey }

const countJobs = (raw) => Object.values(raw || {}).reduce((n, jobs) => n + (jobs?.length || 0), 0);

/**
 * The ranked job list, kept outside the pages so switching tabs never has to rank again.
 * It is built in small slices in the background (see useJobRanking), so the page stays responsive.
 * `jobs` keeps showing the previous list until the new one is ready.
 */
export const useRankingStore = create((set) => ({
  jobs: [],
  progress: null, // null when idle, else { done, total } while a list is being built

  /** Ranks `raw` against the skills and titles. Does nothing when this exact list was already asked for. */
  rank: async (raw, { skills = [], titles = [] } = {}) => {
    const skillsKey = skills.join(SEP);
    const titlesKey = titles.join(SEP);
    if (latest && latest.raw === raw && latest.skillsKey === skillsKey && latest.titlesKey === titlesKey) return;

    controller?.abort();
    const mine = new AbortController();
    controller = mine;
    latest = { raw, skillsKey, titlesKey };

    const total = countJobs(raw);
    if (!total) {
      set({ jobs: [], progress: null });
      return;
    }

    let lastEmit = 0;
    set({ progress: { done: 0, total } });
    const jobs = await rankJobsAsync(
      raw,
      { skills, titles },
      {
        signal: mine.signal,
        onProgress: (done) => {
          const now = performance.now();
          if (now - lastEmit < PROGRESS_EVERY_MS) return;
          lastEmit = now;
          set({ progress: { done, total } });
        },
      },
    );
    if (jobs && controller === mine) set({ jobs, progress: null });
  },
}));
