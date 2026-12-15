import { LINK_DEFAULT_LABELS, LINK_KEYS } from '../constants/cvConstants';

/** Returns a safe http(s) URL, or '' when the input can't be linked. */
export const normalizeUrl = (raw = '') => {
  const value = raw.trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return ''; // javascript:, data:, etc.
  return `https://${value}`;
};

/** 'https://www.github.com/me/' -> 'github.com/me' */
export const displayUrl = (raw = '') =>
  raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');

const filled = (list) => list.map((item) => item.value.trim()).filter(Boolean);

/**
 * Builds the contact line shown under the name in the PDF.
 * Each item is { text, href? }. Links with `asText` show a label instead of the URL.
 */
export const buildContactItems = (profile) => {
  const items = [];

  if (profile.location.trim()) items.push({ text: profile.location.trim() });

  filled(profile.phones).forEach((phone) =>
    items.push({ text: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` }),
  );
  filled(profile.emails).forEach((email) => items.push({ text: email, href: `mailto:${email}` }));

  LINK_KEYS.forEach((key) => {
    const link = profile.links[key];
    if (!link?.url.trim()) return;
    items.push({
      text: link.asText ? link.label.trim() || LINK_DEFAULT_LABELS[key] : displayUrl(link.url),
      href: normalizeUrl(link.url) || undefined,
    });
  });

  return items;
};
