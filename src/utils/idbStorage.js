import { del, get, set } from "idb-keyval";

/** IndexedDB JSON storage adapter for Zustand persist. */
export function createIdbStorage() {
  return {
    getItem: async (name) => (await get(name)) ?? null,
    setItem: (name, value) => set(name, value),
    removeItem: (name) => del(name),
  };
}
