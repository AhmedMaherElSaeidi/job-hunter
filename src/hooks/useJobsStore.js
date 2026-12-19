import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createDebouncedIdbStorage } from "../utils/idbStorage";
import { mergeJobs } from "../utils/jobMerge";
import { mergeCoverage } from "../utils/searchCoverage";

const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * Every job found so far, across searches: { [group]: Job[] }, de-duplicated. Saved in IndexedDB.
 * `coverage` remembers which searches already ran and up to when, so a repeat search can skip that part.
 * It lives next to the jobs on purpose: if the jobs go, the memory of having searched for them goes too.
 */
export const useJobsStore = create(
  persist(
    (set, get) => ({
      raw: {},
      coverage: {}, // { [searchUrlTemplate]: { from, to } } in ms
      titles: [], // titles searched so far, used to rank

      /** Adds jobs as they arrive. Returns how many were new. */
      addJobs: (group, items) => get().addRaw({ [group]: items }).added,

      /** Adds { group: Job[] }. Returns { added, duplicates }. */
      addRaw: (incoming) => {
        const { raw, added, duplicates } = mergeJobs(get().raw, incoming);
        if (added) set({ raw });
        return { added, duplicates };
      },

      /** entries: [{ template, from }] that a successful run covered up to `at`. */
      markCovered: (entries, at) => {
        if (!entries?.length) return;
        const coverage = { ...get().coverage };
        for (const { template, from } of entries) coverage[template] = mergeCoverage(coverage[template], from, at);
        set({ coverage });
      },

      addTitles: (list) => {
        const titles = [...get().titles];
        for (const t of list || []) if (t && !titles.some((x) => sameText(x, t))) titles.push(t);
        if (titles.length !== get().titles.length) set({ titles });
      },

      clear: () => set({ raw: {}, coverage: {}, titles: [] }),
    }),
    {
      name: "huntly-jobs",
      version: 1,
      storage: createDebouncedIdbStorage(),
      partialize: (s) => ({ raw: s.raw, coverage: s.coverage, titles: s.titles }),
    },
  ),
);
