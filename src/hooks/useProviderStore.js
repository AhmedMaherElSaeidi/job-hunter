import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PROVIDER_ID, PROVIDER_LIST } from "../services/providers";
import { providerOrder, searchJobs, testProvider } from "../services/jobSourceService";

const emptyAccounts = () => Object.fromEntries(PROVIDER_LIST.map((p) => [p.id, { token: "", remember: false }]));

export const useProviderStore = create(
  persist(
    (set, get) => {
      const patchAccount = (id, patch) =>
        set((s) => ({ accounts: { ...s.accounts, [id]: { ...s.accounts[id], ...patch } } }));
      const log = (line) => set((s) => ({ log: [...s.log, line] }));

      return {
        selectedId: DEFAULT_PROVIDER_ID,
        autoFallback: true,
        accounts: emptyAccounts(),

        // transient
        status: {}, // { [id]: { ok, text } }
        testing: {}, // { [id]: boolean }
        searching: false,
        steps: [],
        log: [],
        lastSearch: null,

        select: (selectedId) => set({ selectedId }),
        setAutoFallback: (autoFallback) => set({ autoFallback }),
        setToken: (id, token) => {
          patchAccount(id, { token });
          set((s) => ({ status: { ...s.status, [id]: null } }));
        },
        setRemember: (id, remember) => patchAccount(id, { remember }),

        testConnection: async (id) => {
          set((s) => ({ testing: { ...s.testing, [id]: true }, status: { ...s.status, [id]: null } }));
          try {
            const { label } = await testProvider(id, get().accounts[id]?.token);
            set((s) => ({ status: { ...s.status, [id]: { ok: true, text: label ? `Connected as ${label}` : "Connected" } } }));
            return true;
          } catch (e) {
            set((s) => ({ status: { ...s.status, [id]: { ok: false, text: e?.message || "Connection test failed." } } }));
            return false;
          } finally {
            set((s) => ({ testing: { ...s.testing, [id]: false } }));
          }
        },

        /** params: { urls, limit, windowKey, name } or { groups, windowKey }. Returns { raw, used, failed, costUsd } or null. */
        search: async (params) => {
          const s = get();
          set({ searching: true, log: [], steps: [], lastSearch: null });
          try {
            const result = await searchJobs({
              order: providerOrder(s),
              accounts: s.accounts,
              params,
              onLog: log,
              onStep: (step) =>
                set((st) => {
                  const i = st.steps.findIndex((x) => x.name === step.name);
                  const next = [...st.steps];
                  if (i >= 0) next[i] = { ...next[i], ...step };
                  else next.push(step);
                  return { steps: next };
                }),
            });
            set({ lastSearch: result, searching: false });
            return result;
          } catch (e) {
            log(e.message || "Search failed.");
            set({ searching: false });
            return null;
          }
        },
      };
    },
    {
      name: "huntly-providers",
      version: 1,
      // tokens are only saved when "Remember on this browser" is on for that provider
      partialize: (s) => ({
        selectedId: s.selectedId,
        autoFallback: s.autoFallback,
        accounts: Object.fromEntries(
          Object.entries(s.accounts).map(([id, a]) => [id, { remember: a.remember, token: a.remember ? a.token : "" }])
        ),
      }),
      merge: (saved, current) => ({
        ...current,
        ...saved,
        accounts: { ...current.accounts, ...(saved?.accounts || {}) },
      }),
    }
  )
);