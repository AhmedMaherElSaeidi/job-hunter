import { CV_STORAGE_KEY } from '../constants/cvConstants';
import { normalizeCv } from '../utils/cvFactories';

export const loadCv = () => {
  try {
    const raw = localStorage.getItem(CV_STORAGE_KEY);
    return normalizeCv(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeCv(null);
  }
};

export const saveCv = (cv) => {
  try {
    localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cv));
  } catch {
    // Storage full or unavailable (private mode): the editor still works in memory.
  }
};

export const clearCv = () => {
  try {
    localStorage.removeItem(CV_STORAGE_KEY);
  } catch {
    // ignore
  }
};
