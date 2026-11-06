import { SITES } from './constants.js';

/**
 * @param {string} hostname
 * @returns {'trendyol'|'akakce'|'sahibinden'|null}
 */
export function detectSite(hostname) {
  const host = String(hostname ?? '').toLowerCase();
  for (const site of SITES) {
    if (host === site.hostname || host.endsWith(`.${site.hostname}`)) {
      return site.id;
    }
  }
  return null;
}

/**
 * @param {string} siteId
 */
export function siteName(siteId) {
  return SITES.find((site) => site.id === siteId)?.name ?? siteId;
}
