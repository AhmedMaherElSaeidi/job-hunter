import {
  DEFAULT_SECTION_ORDER,
  EDUCATION_DATE_MODE,
  LINK_KEYS,
} from '../constants/cvConstants';
import { uid } from './uid';

export const createContact = (value = '') => ({ id: uid(), value });

export const createLink = () => ({ url: '', asText: false, label: '' });

/** Shared by Work Experience and Internships: both use this exact template. */
export const createEntry = () => ({
  id: uid(),
  role: '',
  company: '',
  location: '',
  from: '', // 'YYYY' or 'YYYY-MM'
  to: '',
  current: false,
  bullets: '', // one bullet per line
});

export const createEducation = () => ({
  id: uid(),
  degree: '',
  institution: '',
  location: '',
  details: '',
  dateMode: EDUCATION_DATE_MODE.YEAR,
  gradDate: '', // used by "year" and "monthYear" modes
  from: '', // used by "range" mode
  to: '',
  current: false,
});

export const createSkillGroup = () => ({ id: uid(), label: '', items: '' });

export const createInitialCv = () => ({
  profile: {
    fullName: '',
    title: '',
    location: '',
    phones: [createContact()],
    emails: [createContact()],
    links: Object.fromEntries(LINK_KEYS.map((key) => [key, createLink()])),
  },
  summary: '',
  experience: [createEntry()],
  internships: [],
  education: [createEducation()],
  skills: [createSkillGroup()],
  additional: [],
  sectionOrder: [...DEFAULT_SECTION_ORDER],
});

const asList = (value, fallback) => (Array.isArray(value) ? value : fallback);

/** Merge stored data over the defaults so older saves never crash the editor. */
export const normalizeCv = (stored) => {
  const base = createInitialCv();
  if (!stored || typeof stored !== 'object') return base;

  const storedProfile = stored.profile ?? {};
  const links = Object.fromEntries(
    LINK_KEYS.map((key) => [key, { ...base.profile.links[key], ...storedProfile.links?.[key] }]),
  );

  const order = [
    ...new Set(asList(stored.sectionOrder, []).filter((k) => DEFAULT_SECTION_ORDER.includes(k))),
  ];
  DEFAULT_SECTION_ORDER.forEach((key) => {
    if (!order.includes(key)) order.push(key);
  });

  return {
    ...base,
    ...stored,
    profile: {
      ...base.profile,
      ...storedProfile,
      phones: asList(storedProfile.phones, base.profile.phones),
      emails: asList(storedProfile.emails, base.profile.emails),
      links,
    },
    experience: asList(stored.experience, base.experience),
    internships: asList(stored.internships, base.internships),
    education: asList(stored.education, base.education),
    skills: asList(stored.skills, base.skills),
    additional: asList(stored.additional, base.additional),
    sectionOrder: order,
  };
};
