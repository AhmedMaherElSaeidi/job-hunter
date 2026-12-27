import { create } from "zustand";

const DEFAULT_DURATION = 4200;
let nextToastId = 0;
const timers = new Map();

/** Lightweight transient toast queue. Mounted once by `<Toaster />` in Layout. */
export const useToastStore = create((set, get) => ({
  toasts: [],

  show: ({ title = "", message, tone = "info", duration = DEFAULT_DURATION }) => {
    if (!message) return null;
    // Avoid stacking duplicate active toasts with the exact same message.
    const existing = get().toasts.find((t) => t.message === message && t.tone === tone);
    const id = existing ? existing.id : `toast-${++nextToastId}`;

    if (timers.has(id)) {
      clearTimeout(timers.get(id));
      timers.delete(id);
    }

    if (existing) {
      set((s) => ({
        toasts: s.toasts.map((t) => (t.id === id ? { ...t, title, message, tone } : t)),
      }));
    } else {
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, message, tone }] }));
    }

    if (duration > 0) {
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          get().dismiss(id);
        }, duration),
      );
    }
    return id;
  },

  dismiss: (id) => {
    if (timers.has(id)) {
      clearTimeout(timers.get(id));
      timers.delete(id);
    }
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));
