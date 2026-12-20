import { create } from "zustand";

/** Whether the guided tour is showing, and which step. Not saved: the tour starts from step 1 each time. */
export const useTourStore = create((set) => ({
  open: false,
  step: 0,
  start: () => set({ open: true, step: 0 }),
  stop: () => set({ open: false }),
  go: (step) => set({ step }),
}));
