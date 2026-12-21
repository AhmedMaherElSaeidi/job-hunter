import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_SEARCH, REGIONS } from "../constants/searchConstants";
import { buildPlanGroups, planStats } from "../services/jobSourceService";
import { effectiveTitles } from "../utils/cvPositions";
import { resolveTargets } from "../utils/searchPlan";
import { useCvStore } from "./useCvStore";
import { estimateSearch, urlDaysOf } from "../utils/searchCost";
import { useCostStore } from "./useCostStore";
import { useJobsStore } from "./useJobsStore";
import { useProviderStore } from "./useProviderStore";

const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();
const without = (list, value) => list.filter((x) => !sameText(x, value));

let controller = null; // aborts the search that is running (not state: it is never drawn)

export const useSearchStore = create(
  persist(
    (set, get) => ({
      ...DEFAULT_SEARCH,

      // transient
      running: false,
      stopping: false, // Stop was pressed and the runs are being ended
      stopped: false, // the last search was stopped before it finished
      error: "",
      lastRun: null, // { titles, windowKey, used, failed, costUsd, estimateUsd, urls, skippedUrls, narrowedUrls, upToDate, stopped, at }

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

      /** Stops the search that is running. Jobs that already arrived are kept. */
      stop: () => {
        if (!controller || get().stopping) return;
        set({ stopping: true });
        controller.abort();
      },

      /** Builds the plan from the person's choices and runs it with the selected provider. */
      run: async () => {
        if (get().running) return;
        const s = get();
        const titles = effectiveTitles(s, useCvStore.getState().cv);
        const targets = resolveTargets(s);
        const providers = useProviderStore.getState();
        controller = new AbortController();
        const { signal } = controller;
        set({ running: true, stopping: false, stopped: false, error: "" });
        try {
          const plan = { titles, targets, mode: s.mode, visa: s.visa };
          const groups = buildPlanGroups(providers.selectedId, plan);
          useJobsStore.getState().addTitles(titles);
          const coverage = s.onlyNew ? useJobsStore.getState().coverage : {};
          const estimateUsd = estimateSearch({ groups, coverage, windowKey: s.windowKey, samples: useCostStore.getState().samples }).likelyUsd;
          // Jobs go to the jobs store as they arrive and are added to the ones already there.
          const result = await providers.search({
            groups,
            windowKey: s.windowKey,
            signal,
            coverage,
            onResults: (name, items) => useJobsStore.getState().addJobs(name, items),
            onCovered: (entries, at) => useJobsStore.getState().markCovered(entries, at),
          });
          if (!result) throw new Error(useProviderStore.getState().log.at(-1) || "Search failed.");
          // A search that ran to the end shows what a search costs; stopped or failed ones would understate it.
          if (typeof result.costUsd === "number" && !result.stopped && !result.failed.length) {
            useCostStore.getState().record(result.costUsd, urlDaysOf(result.urlSeconds));
          }
          set({
            running: false,
            stopping: false,
            stopped: !!result.stopped,
            lastRun: {
              titles,
              windowKey: s.windowKey,
              used: result.used,
              failed: result.failed,
              costUsd: result.costUsd,
              estimateUsd,
              urls: planStats(providers.selectedId, plan)?.urls ?? 0,
              skippedUrls: result.skippedUrls,
              narrowedUrls: result.narrowedUrls,
              upToDate: result.upToDate,
              stopped: !!result.stopped,
              at: Date.now(),
            },
          });
        } catch (e) {
          set({ running: false, stopping: false, error: e?.message || "Search failed." });
        } finally {
          controller = null;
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