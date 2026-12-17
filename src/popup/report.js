/**
 * "Report a problem": a plain-text summary the user pastes into a GitHub
 * issue. It holds counts and settings only, never page content, and the page
 * address without its query string or fragment (they can carry searches or
 * session tokens). Nothing is sent anywhere: the popup copies it to the
 * clipboard and opens the issue form.
 */

/**
 * @param {string|undefined} url
 * @returns {string}
 */
export function pageForReport(url) {
  try {
    const { protocol, origin, pathname } = new URL(url ?? '');
    return /^https?:$/.test(protocol) ? `${origin}${pathname}` : `${protocol} page`;
  } catch {
    return 'unknown';
  }
}

/** @param {number|undefined} timestamp */
function isoOrUnknown(timestamp) {
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString().replace(/\.\d+Z$/, 'Z') : 'unknown';
}

/**
 * @param {{
 *   version: string,
 *   url?: string,
 *   status: { site: string, candidates?: number, conversions?: number, fallbackPanel?: boolean }|null,
 *   settings: { enabled: boolean, currencies: string[], displayMode: string },
 *   rates: { updatedAt?: number, providerUpdatedAt?: number, source: string },
 *   browser: string,
 *   locale: string,
 * }} details
 * @returns {string}
 */
export function buildReport({ version, url, status, settings, rates, browser, locale }) {
  const count = (value) => (Number.isFinite(value) ? String(value) : 'n/a');
  return [
    `Convertili ${version} page report`,
    `Page: ${pageForReport(url)}`,
    `Site: ${status?.site ?? 'not running'}`,
    `Conversion: ${settings.enabled ? 'on' : 'off'} · ${settings.currencies.join(', ')} · ${settings.displayMode} cards`,
    `Price elements matched: ${count(status?.candidates)}`,
    `Conversions shown: ${count(status?.conversions)}`,
    `Product panel: ${status ? (status.fallbackPanel ? 'shown' : 'not shown') : 'n/a'}`,
    `Rates: published ${isoOrUnknown(rates.providerUpdatedAt)}, checked ${isoOrUnknown(rates.updatedAt)}, ${rates.source || 'no source'}`,
    `Browser: ${browser} · UI language: ${locale}`,
    '',
    'What looks wrong? (a price without a conversion, a wrong amount, a misplaced or overlapping chip…)',
    '',
  ].join('\n');
}

/** @param {string} userAgent */
export function browserName(userAgent) {
  // Edge's user agent also says Chrome, so look for Edge first.
  const edge = /Edg\/(\d+)/.exec(userAgent ?? '');
  if (edge) return `Edge ${edge[1]}`;
  const chrome = /Chrome\/(\d+)/.exec(userAgent ?? '');
  return chrome ? `Chrome ${chrome[1]}` : 'unknown';
}
