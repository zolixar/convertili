import { SITES } from './constants.js';

/**
 * @param {string} hostname
 * @returns {string|null} a site id from SITES, or null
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

/**
 * The match pattern that grants access to one site, or null when the URL
 * cannot be remembered (not http/https).
 *
 * @param {string|undefined} url
 * @returns {string|null}
 */
export function originPattern(url) {
  try {
    const { protocol, hostname } = new URL(url ?? '');
    return /^https?:$/.test(protocol) && hostname ? `${protocol}//${hostname}/*` : null;
  } catch {
    return null;
  }
}

/**
 * The host-access patterns the user chose ("Always convert on …"): every
 * granted origin except the ones the manifest always has.
 *
 * @param {string[]} granted from chrome.permissions.getAll()
 * @param {{ host_permissions?: string[], content_scripts?: { matches?: string[] }[] }} manifest
 * @returns {string[]}
 */
export function rememberedOrigins(granted, manifest) {
  const required = new Set([
    ...(manifest.host_permissions ?? []),
    ...(manifest.content_scripts ?? []).flatMap((script) => script.matches ?? []),
  ]);
  return granted.filter((origin) => !required.has(origin));
}

/**
 * A readable name for a remembered pattern: its hostname, or the pattern
 * itself when it is a wildcard such as https://*\/*.
 *
 * @param {string} pattern
 */
export function patternLabel(pattern) {
  const match = /^https?:\/\/([^/*]+)\/\*$/.exec(pattern);
  return match ? match[1] : pattern;
}
