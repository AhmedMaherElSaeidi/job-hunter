import { SECTION } from '../constants/cvConstants';
import { formatEducationDate } from './dates';

/** 'text\n- more' -> ['text', 'more'] (leading bullet characters are stripped). */
export const splitLines = (text = '') =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s+/, '').trim())
    .filter(Boolean);

export const isEntryFilled = (entry) =>
  Boolean(entry.role.trim() || entry.company.trim() || splitLines(entry.bullets).length);

export const isEducationFilled = (edu) =>
  Boolean(edu.degree.trim() || edu.institution.trim() || formatEducationDate(edu));

export const isSkillGroupFilled = (group) => Boolean(group.items.trim());

/** Empty sections are left out of the PDF entirely. */
export const isSectionEmpty = (key, cv) => {
  switch (key) {
    case SECTION.SUMMARY:
      return !cv.summary.trim();
    case SECTION.EXPERIENCE:
    case SECTION.INTERNSHIPS:
      return !cv[key].some(isEntryFilled);
    case SECTION.EDUCATION:
      return !cv.education.some(isEducationFilled);
    case SECTION.SKILLS:
      return !cv.skills.some(isSkillGroupFilled);
    case SECTION.ADDITIONAL:
      return !cv.additional.some((item) => item.value.trim());
    default:
      return true;
  }
};
