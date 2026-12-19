import { create } from "zustand";

/**
 * Jobs found by a search, or loaded from a CSV file: { [group]: Job[] }.
 * Kept in memory only. The CSV download in the sidenav is how results are saved between sessions.
 * The search module should call setRaw(result.raw) when a search finishes.
 */
export const useResultsStore = create((set) => ({
  raw: null,
  source: "", // "search" | "csv"
  setRaw: (raw, source = "search") => set({ raw, source }),
  clear: () => set({ raw: null, source: "" }),
}));

export const countJobs = (raw) => Object.values(raw || {}).reduce((n, jobs) => n + (jobs?.length || 0), 0);
