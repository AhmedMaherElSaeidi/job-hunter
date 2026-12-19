import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_SEARCH, REGIONS } from "../constants/searchConstants";
import { buildPlanGroups, planStats } from "../services/jobSourceService";
import { effectiveTitles } from "../utils/cvPositions";
import { resolveTargets } from "../utils/searchPlan";
import { useCvStore } from "./useCvStore";
import { useJobsStore } from "./useJobsStore";
import { useProviderStore } from "./useProviderStore";

const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();
const without = (list, value) => list.filter((x) => !sameText(x, value));

export const useSearchStore = create(
  persist(
    (set, get) => ({
      ...DEFAULT_SEARCH,

      // transient
      running: false,
      error: "",
      lastRun: null, // { titles, windowKey, used, failed, costUsd, urls, skippedUrls, narrowedUrls, upToDate, at }

      setWindow: (windowKey) => set({ windowKey }),
      setMode: (mode) => set({ mode }),
      setVisa: (visa) => set({ visa }),
      setOnlyNew: (onlyNew) => set({ onlyNew }),

      // ---- titles
      addTitle: (title) => {
        const t = String(title || "").trim();
        if (!t) return;
        const s = get();
        set({ customTitles: [...without(s.customTitles, t), t], cvOff: without(s.cvOff, t) });
      },
      removeTitle: (title) => set({ customTitles: without(get().customTitles, title) }),
      toggleCvTitle: (title) => {
        const off = get().cvOff;
        set({ cvOff: off.some((x) => sameText(x, title)) ? without(off, title) : [...off, title] });
      },

      // ---- places
      toggleRegion: (id) => {
        const { regions } = get();
        set({ regions: regions.includes(id) ? regions.filter((r) => r !== id) : [...regions, id] });
      },
      /** Ticks or unticks one country of a region. */
      toggleRegionCountry: (regionId, country) => {
        const region = REGIONS.find((r) => r.id === regionId);
        if (!region) return;
        const s = get();
        const current = s.regionCountries[regionId] ?? region.countries;
        const next = current.includes(country)
          ? current.filter((c) => c !== country)
          : [...current, country];
        set({ regionCountries: { ...s.regionCountries, [regionId]: next } });
      },
      /** Ticks all (undefined) or none ([]) of a region's countries. */
      setRegionCountries: (regionId, list) => {
        const { regionCountries } = get();
        const next = { ...regionCountries };
        if (list === undefined) delete next[regionId];
        else next[regionId] = list;
        set({ regionCountries: next });
      },
      addCountry: (country) => {
        const c = String(country || "").trim();
        if (c && !get().extraCountries.some((x) => sameText(x, c)))
          set({ extraCountries: [...get().extraCountries, c] });
      },
      removeCountry: (country) => set({ extraCountries: without(get().extraCountries, country) }),

      /** Builds the plan from the person's choices and runs it with the selected provider. */
      run: async () => {
        const s = get();
        const titles = effectiveTitles(s, useCvStore.getState().cv);
        const targets = resolveTargets(s);
        const providers = useProviderStore.getState();
        set({ running: true, error: "" });
        try {
          const plan = { titles, targets, mode: s.mode, visa: s.visa };
          const groups = buildPlanGroups(providers.selectedId, plan);
          useJobsStore.getState().addTitles(titles);
          // Jobs go to the jobs store as they arrive and are added to the ones already there.
          const result = await providers.search({
            groups,
            windowKey: s.windowKey,
            coverage: s.onlyNew ? useJobsStore.getState().coverage : {},
            onResults: (name, items) => useJobsStore.getState().addJobs(name, items),
            onCovered: (entries, at) => useJobsStore.getState().markCovered(entries, at),
          });
          if (!result) throw new Error(useProviderStore.getState().log.at(-1) || "Search failed.");
          set({
            running: false,
            lastRun: {
              titles,
              windowKey: s.windowKey,
              used: result.used,
              failed: result.failed,
              costUsd: result.costUsd,
              urls: planStats(providers.selectedId, plan)?.urls ?? 0,
              skippedUrls: result.skippedUrls,
              narrowedUrls: result.narrowedUrls,
              upToDate: result.upToDate,
              at: Date.now(),
            },
          });
        } catch (e) {
          set({ running: false, error: e?.message || "Search failed." });
        }
      },
    }),
    {
      name: "huntly-search",
      version: 1,
      partialize: (s) => Object.fromEntries(Object.keys(DEFAULT_SEARCH).map((k) => [k, s[k]])),
    },
  ),
);
