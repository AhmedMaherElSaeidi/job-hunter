import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createIdbStorage } from "../utils/idbStorage";
import { applyPageMargins, applySectionOrder, applySectionRemoval, applySectionRename, applySectionUpdate, clearCvEdits, createBlankCv, exportCvDocx, exportCvPdf, processCvUpload } from "../services/cvService";

export const useCvStore = create(
  persist(
    (set, get) => ({
      cv: null,
      busy: false,
      error: "",

      uploadCv: async (file, existingSkills = {}) => {
        if (!file) return [];
        set({ busy: true, error: "" });
        try {
          const { cv, newSkills } = await processCvUpload(file, existingSkills);
          set({ cv, busy: false, error: "" });
          return newSkills;
        } catch (e) {
          set({ busy: false, error: e.message || "Could not read CV file." });
          return [];
        }
      },

      createBlankCv: () => set({ cv: createBlankCv(), busy: false, error: "" }),
      setCv: (cv) => set({ cv }),
      removeCv: () => set({ cv: null, busy: false, error: "" }),

      updateSection: (key, value) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionUpdate(cv, key, value) });
      },

      removeSection: (key) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionRemoval(cv, key) });
      },

      setOrder: (order) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionOrder(cv, order) });
      },

      renameSection: (key, title) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionRename(cv, key, title) });
      },

      setMargins: (margins) => {
        const cv = get().cv;
        if (cv) set({ cv: applyPageMargins(cv, margins) });
      },

      resetEdits: () => {
        const cv = get().cv;
        if (cv) set({ cv: clearCvEdits(cv) });
      },

      downloadPdf: () => exportCvPdf(get().cv),
      downloadDocx: () => exportCvDocx(get().cv),
    }),
    {
      name: "huntly-cv",
      version: 1,
      storage: createJSONStorage(() => createIdbStorage()),
      partialize: (s) => ({ cv: s.cv }),
    }
  )
);