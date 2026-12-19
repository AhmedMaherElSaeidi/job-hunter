import { create } from "zustand";

const KEY = "jh-theme"; // same key the toggle always used, so a saved choice carries over
const query = matchMedia("(prefers-color-scheme: dark)");

const readSaved = () => {
  try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; }
};
const resolveDark = (theme) => theme === "dark" || (theme === "system" && query.matches);

/**
 * The colour theme: "light", "dark" or "system" (follow the device).
 * `dark` is the resolved result, so components never have to check the device themselves.
 * The theme is painted on <html> as soon as this file loads, before React renders anything,
 * so the loading screen already uses the right colours.
 */
export const useThemeStore = create((set, get) => ({
  theme: readSaved(),
  dark: resolveDark(readSaved()),

  setTheme: (theme) => {
    try { localStorage.setItem(KEY, theme); } catch { /* storage blocked: the choice lasts until reload */ }
    set({ theme, dark: resolveDark(theme) });
  },

  // The device switched between light and dark while "system" is selected.
  syncSystem: () => set({ dark: resolveDark(get().theme) }),
}));

const paint = (dark) => { document.documentElement.dataset.theme = dark ? "dark" : "light"; };

paint(useThemeStore.getState().dark);
useThemeStore.subscribe((state, prev) => { if (state.dark !== prev.dark) paint(state.dark); });
query.addEventListener("change", () => useThemeStore.getState().syncSystem());
