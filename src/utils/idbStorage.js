import { del, get, set } from "idb-keyval";

/** IndexedDB JSON storage adapter for Zustand persist. */
export function createIdbStorage() {
  return {
    getItem: async (name) => (await get(name)) ?? null,
    setItem: (name, value) => set(name, value),
    removeItem: (name) => del(name),
  };
}


/**
 * IndexedDB adapter for Zustand persist that keeps the state as an object (no JSON text) and writes it
 * once things go quiet, so a burst of updates (jobs arriving while a search runs) costs one write.
 */
export function createDebouncedIdbStorage(wait = 1500) {
  let timer = null;
  let latest = null;
  const flush = async () => {
    clearTimeout(timer);
    timer = null;
    if (!latest) return;
    const [name, value] = latest;
    latest = null;
    await set(name, value);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }
  return {
    getItem: async (name) => (await get(name)) ?? null,
    setItem: (name, value) => {
      latest = [name, value];
      clearTimeout(timer);
      timer = setTimeout(flush, wait);
    },
    removeItem: async (name) => {
      clearTimeout(timer);
      latest = null;
      await del(name);
    },
  };
}
