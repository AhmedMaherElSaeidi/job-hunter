import { create } from "zustand";
import { persist } from "zustand/middleware";

const KEEP = 8; // the most recent searches the estimate learns from

/**
 * What past searches really cost, so the estimate gets closer to the truth with use.
 * samples: [{ usd, urlDays }] where urlDays is the search URLs that ran times the days each asked for.
 */
export const useCostStore = create(
  persist(
    (set, get) => ({
      samples: [],
      record: (usd, urlDays) => {
        if (!(usd >= 0) || !(urlDays > 0)) return;
        set({ samples: [...get().samples, { usd, urlDays }].slice(-KEEP) });
      },
      reset: () => set({ samples: [] }),
    }),
    { name: "huntly-cost", version: 1 },
  ),
);
