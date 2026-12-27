import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PROVIDER_ID, PROVIDER_LIST, getProvider } from "../services/providers";
import { credentialOrder, getProviderQuota, searchJobs, testProvider } from "../services/jobSourceService";
import { emptyAccount, newToken } from "../services/providers/tokens";

const emptyAccounts = () => Object.fromEntries(PROVIDER_LIST.map((p) => [p.id, emptyAccount()]));

/** Saved account -> account with every field present and at least one token row to type into. */
const normalizeAccount = (saved) => {
  const base = emptyAccount();
  const tokens = Array.isArray(saved?.tokens) ? saved.tokens.filter((t) => t?.id) : [];
  return {
    name: typeof saved?.name === "string" ? saved.name : "",
    apiUrl: typeof saved?.apiUrl === "string" ? saved.apiUrl : "",
    remember: !!saved?.remember,
    autoSwitch: saved?.autoSwitch ?? base.autoSwitch,
    tokens: tokens.length ? tokens : base.tokens,
  };
};

export const useProviderStore = create(
  persist(
    (set, get) => {
      const patchAccount = (id, patch) =>
        set((s) => ({ accounts: { ...s.accounts, [id]: { ...s.accounts[id], ...patch } } }));
      const patchResult = (id, tokenId, result) =>
        set((s) => ({
          results: { ...s.results, [id]: { ...s.results[id], [tokenId]: result } },
        }));
      const patchQuota = (id, tokenId, value) =>
        set((s) => ({ quota: { ...s.quota, [id]: { ...s.quota[id], [tokenId]: value } } }));
      const patchName = (id, tokenId, name) =>
        name && set((s) => ({ names: { ...s.names, [id]: { ...s.names[id], [tokenId]: name } } }));
      const log = (line) => set((s) => ({ log: [...s.log, line] }));

      return {
        selectedId: DEFAULT_PROVIDER_ID,
        accounts: emptyAccounts(), // { [providerId]: { tokens: [{ id, value }], remember, autoSwitch } }

        // transient
        results: {}, // { [providerId]: { [tokenId]: { ok, text } | null } } - last connection test
        testing: {}, // { [providerId]: boolean }
        quota: {}, // { [providerId]: { [tokenId]: { state: "loading" | "ok" | "error", leftUsd, limitUsd, resetsAt, ... } } }
        sources: {}, // { [providerId]: { state: "loading" | "ok" | "error", items: string[], error?: string } }
        names: {}, // { [providerId]: { [tokenId]: "@username" } } - account behind each token, learned from a test or a quota read
        searching: false,
        steps: [],
        log: [],
        lastSearch: null,

        select: (selectedId) => set({ selectedId }),
        clear: () =>
          set({
            selectedId: DEFAULT_PROVIDER_ID,
            accounts: emptyAccounts(),
            results: {},
            testing: {},
            quota: {},
            sources: {},
            names: {},
            steps: [],
            log: [],
            lastSearch: null,
          }),
        setName: (id, name) => patchAccount(id, { name }),
        setApiUrl: (id, apiUrl) => {
          patchAccount(id, { apiUrl });
          set((s) => ({ results: { ...s.results, [id]: {} }, sources: { ...s.sources, [id]: undefined } }));
        },
        setRemember: (id, remember) => patchAccount(id, { remember }),
        setAutoSwitch: (id, autoSwitch) => patchAccount(id, { autoSwitch }),

        addToken: (id) => {
          const token = newToken();
          patchAccount(id, { tokens: [token, ...get().accounts[id].tokens] });
          return token;
        },
        setToken: (id, tokenId, value) => {
          patchAccount(id, {
            tokens: get().accounts[id].tokens.map((t) => (t.id === tokenId ? { ...t, value } : t)),
          });
          patchResult(id, tokenId, null);
        },
        removeToken: (id, tokenId) => {
          const rest = get().accounts[id].tokens.filter((t) => t.id !== tokenId);
          patchAccount(id, { tokens: rest.length ? rest : [newToken()] }); // always keep one row to type into
          patchResult(id, tokenId, null);
        },

        /** Puts the token `activeId` where the token `overId` is (drag and drop). Tokens are tried in this order. */
        moveToken: (id, activeId, overId) => {
          const tokens = [...get().accounts[id].tokens];
          const from = tokens.findIndex((t) => t.id === activeId);
          const to = tokens.findIndex((t) => t.id === overId);
          if (from < 0 || to < 0 || from === to) return;
          tokens.splice(to, 0, tokens.splice(from, 1)[0]);
          patchAccount(id, { tokens });
        },

        /** Tests every non-empty token of the provider in parallel. Resolves true when all of them work. */
        testConnection: async (id) => {
          const account = get().accounts[id];
          const tokens = account.tokens.filter((t) => t.value.trim());
          if (!tokens.length) return false;
          set((s) => ({ testing: { ...s.testing, [id]: true }, results: { ...s.results, [id]: {} } }));
          try {
            const oks = await Promise.all(
              tokens.map(async (t) => {
                try {
                  const { label, detail } = await testProvider(id, t.value, account);
                  patchResult(id, t.id, {
                    ok: true,
                    text: detail || (label ? `Connected as ${label}` : "Connected"),
                  });
                  patchName(id, t.id, label);
                  return true;
                } catch (e) {
                  patchResult(id, t.id, { ok: false, text: e?.message || "Connection test failed." });
                  return false;
                }
              }),
            );
            return oks.every(Boolean);
          } finally {
            set((s) => ({ testing: { ...s.testing, [id]: false } }));
          }
        },

        /** Reads the monthly quota left on every non-empty token of the provider, in parallel. */
        refreshQuota: async (id) => {
          if (!getProvider(id).getQuota) return;
          const tokens = get().accounts[id].tokens.filter((t) => t.value.trim());
          await Promise.all(
            tokens.map(async (t) => {
              patchQuota(id, t.id, { ...get().quota[id]?.[t.id], state: "loading" });
              try {
                const quota = await getProviderQuota(id, t.value);
                patchQuota(id, t.id, { state: "ok", ...quota });
                patchName(id, t.id, quota.username && `@${quota.username}`);
              } catch (e) {
                patchQuota(id, t.id, { state: "error", text: e?.message || "Could not read the quota." });
              }
            }),
          );
        },

        /** Fetches enabled source names from providers that expose a live source list (e.g. RoleRadar). */
        refreshSources: async (id) => {
          const provider = getProvider(id);
          if (!provider.getSources) return;
          const account = get().accounts[id];
          const token = account?.tokens?.find((t) => t.value.trim())?.value.trim() || "";
          if (!account?.apiUrl?.trim() || !token) {
            set((s) => ({ sources: { ...s.sources, [id]: undefined } }));
            return;
          }
          set((s) => ({
            sources: { ...s.sources, [id]: { ...(s.sources[id] || {}), state: "loading" } },
          }));
          try {
            const items = await provider.getSources(token, account);
            set((s) => ({ sources: { ...s.sources, [id]: { state: "ok", items } } }));
          } catch (e) {
            set((s) => ({
              sources: { ...s.sources, [id]: { state: "error", items: [], error: e?.message || "Could not load sources." } },
            }));
          }
        },

        /** params: { urls, limit, windowKey, name } or { groups, windowKey }. Returns { raw, used, failed, costUsd } or null. */
        search: async (params) => {
          const s = get();
          set({ searching: true, log: [], steps: [], lastSearch: null });
          try {
            const result = await searchJobs({
              order: credentialOrder(s),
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
            get().refreshQuota(s.selectedId); // show what the search used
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
      version: 2,
      // v1 kept one `token` per provider and a global `autoFallback`
      migrate: (saved, version) => {
        if (version < 2 && saved) {
          const accounts = Object.fromEntries(
            Object.entries(saved.accounts || {}).map(([id, a]) => [
              id,
              {
                remember: !!a?.remember,
                autoSwitch: saved.autoFallback ?? true,
                tokens: a?.token ? [newToken(a.token)] : [],
              },
            ]),
          );
          return { selectedId: saved.selectedId, accounts };
        }
        return saved;
      },
      // tokens are only saved when "Remember on this browser" is on for that provider
      partialize: (s) => ({
        selectedId: s.selectedId,
        accounts: Object.fromEntries(
          Object.entries(s.accounts).map(([id, a]) => [
            id,
            {
              name: a.name || "",
              apiUrl: a.apiUrl || "",
              remember: a.remember,
              autoSwitch: a.autoSwitch,
              tokens: a.remember ? a.tokens : [],
            },
          ]),
        ),
      }),
      merge: (saved, current) => {
        const savedAccounts = saved?.accounts || {};
        const migratedSelected = saved?.selectedId === "other" ? "roleradar" : saved?.selectedId;
        return {
          ...current,
          selectedId: migratedSelected && PROVIDER_LIST.some((p) => p.id === migratedSelected) ? migratedSelected : current.selectedId,
          accounts: Object.fromEntries(
            PROVIDER_LIST.map((p) => [
              p.id,
              normalizeAccount(savedAccounts[p.id] || (p.id === "roleradar" ? savedAccounts.other : undefined)),
            ]),
          ),
        };
      },
    },
  ),
);