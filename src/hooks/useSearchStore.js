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
        const { regions, regionCountries } = get();
        const off = regions.includes(id);
        const nextRegions = off ? regions.filter((r) => r !== id) : [...regions, id];
        if (!off && Array.isArray(regionCountries[id]) && regionCountries[id].length === 0) {
          const nextCountries = { ...regionCountries };
          delete nextCountries[id];
          set({ regions: nextRegions, regionCountries: nextCountries });
          return;
        }
        set({ regions: nextRegions });
      },
      /** Ticks or unticks one country of a region. Deselects the region if no countries remain. */
      toggleRegionCountry: (regionId, country) => {
        const region = REGIONS.find((r) => r.id === regionId);
        if (!region) return;
        const s = get();
        const current = s.regionCountries[regionId] ?? region.countries;
        const next = current.includes(country)
          ? current.filter((c) => c !== country)
          : [...current, country];
        const nextCountries = { ...s.regionCountries };
        if (next.length === 0) {
          delete nextCountries[regionId];
          set({ regions: s.regions.filter((r) => r !== regionId), regionCountries: nextCountries });
          return;
        }
        nextCountries[regionId] = next;
        set({ regionCountries: nextCountries });
      },
      /** Ticks all (undefined) or none ([]) of a region's countries. None also deselects the region. */
      setRegionCountries: (regionId, list) => {
        const { regions, regionCountries } = get();
        const nextCountries = { ...regionCountries };
        if (Array.isArray(list) && list.length === 0) {
          delete nextCountries[regionId];
          set({ regions: regions.filter((r) => r !== regionId), regionCountries: nextCountries });
          return;
        }
        if (list === undefined) delete nextCountries[regionId];
        else nextCountries[regionId] = list;
        set({ regionCountries: nextCountries });
      },
      /** Selects the country's continent/region if needed and keeps that country ticked inside it. Returns the region id. */
      selectCountry: (country) => {
        const c = String(country || "").trim();
        const region = REGIONS.find((r) => r.countries.some((x) => sameText(x, c)));
        if (!region) return null;
        const canonical = region.countries.find((x) => sameText(x, c));
        const s = get();
        const regionActive = s.regions.includes(region.id);
        const nextRegions = regionActive ? s.regions : [...s.regions, region.id];
        const prevList = s.regionCountries[region.id];
        const nextRegionCountries = { ...s.regionCountries };
        if (!regionActive) {
          nextRegionCountries[region.id] = [canonical];
        } else if (Array.isArray(prevList) && !prevList.includes(canonical)) {
          nextRegionCountries[region.id] = [...prevList, canonical];
        }
        set({ regions: nextRegions, regionCountries: nextRegionCountries });
        return region.id;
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
          const plan = { titles, targets, mode: s.mode, visa: false };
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