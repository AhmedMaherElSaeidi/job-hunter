import { REGIONS } from "../constants/searchConstants.js";

/** The countries of one region: all of them, and the ones still ticked. */
export function regionCountries(region, search) {
  const configured = search?.regionCountries?.[region.id];
  const active =
    configured === undefined
      ? region.countries
      : region.countries.filter((c) => configured.includes(c));
  return { available: region.countries, active };
}

/**
 * Where to search: [{ id, label, countries }]. One target per ticked region (only its ticked countries),
 * plus one for single countries that no ticked region already covers.
 */
export function resolveTargets(search) {
  const targets = REGIONS.filter((r) => (search?.regions || []).includes(r.id))
    .map((r) => ({ id: r.id, label: r.label, countries: regionCountries(r, search).active }))
    .filter((t) => t.countries.length);
  const covered = new Set(targets.flatMap((t) => t.countries.map((c) => c.toLowerCase())));
  const extra = [...new Set(search?.extraCountries || [])].filter(
    (c) => !covered.has(c.toLowerCase()),
  );
  if (extra.length) targets.push({ id: "countries", label: "Single countries", countries: extra });
  return targets;
}

export const countryCount = (targets) => targets.reduce((n, t) => n + t.countries.length, 0);
