import { CURRENCY_CODES, RATE_SOURCE, RATE_STALE_MS } from './constants.js';

/**
 * Validate and normalize a /v6/latest/TRY response.
 * Rates are stored as "TRY per one unit of currency" which is how the
 * converter needs them (price / rate).
 *
 * @param {unknown} payload
 * @returns {{ rates: Record<string, number>, providerUpdatedAt: number, source: string }}
 */
export function normalizeRatesPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid rate response');
  }

  const data = /** @type {Record<string, any>} */ (payload);
  if (data.result !== 'success') {
    throw new Error(`Rate provider returned "${data.result ?? 'unknown'}"`);
  }
  if (data.base_code !== 'TRY' && data.base !== 'TRY') {
    throw new Error('Rate provider returned an unexpected base currency');
  }
  if (!data.rates || typeof data.rates !== 'object') {
    throw new Error('Rate response has no rates');
  }

  /** @type {Record<string, number>} */
  const rates = {};
  for (const code of CURRENCY_CODES) {
    const parsed = Number(data.rates[code]);
    if (Number.isFinite(parsed) && parsed > 0) {
      rates[code] = 1 / parsed;
    }
  }

  if (Object.keys(rates).length === 0) {
    throw new Error('Rate response contained no usable rates');
  }

  const parsedTimestamp = Date.parse(
    typeof data.time_last_update_utc === 'string' ? data.time_last_update_utc : '',
  );
  const providerUpdatedAt = Number.isFinite(parsedTimestamp)
    ? parsedTimestamp
    : Date.now();

  return { rates, providerUpdatedAt, source: RATE_SOURCE };
}

/**
 * @param {Record<string, number>|undefined} rates
 * @param {string} code
 * @returns {number|null} TRY per one unit of `code`
 */
export function tryPerUnit(rates, code) {
  if (!CURRENCY_CODES.includes(code)) return null;
  const rate = rates?.[code];
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : null;
}

/**
 * @param {number} amount
 * @param {Record<string, number>|undefined} rates
 * @param {string} code
 * @returns {number|null}
 */
export function convertAmount(amount, rates, code) {
  const rate = tryPerUnit(rates, code);
  if (rate === null || !Number.isFinite(amount)) return null;
  return amount / rate;
}

/**
 * Cross rate as "one unit of `from` expressed in `to`".
 *
 * @param {Record<string, number>|undefined} rates
 * @param {string} from
 * @param {string} to
 * @returns {number|null}
 */
export function crossRate(rates, from, to) {
  const fromRate = tryPerUnit(rates, from);
  const toRate = tryPerUnit(rates, to);
  if (fromRate === null || toRate === null) return null;
  return fromRate / toRate;
}

/**
 * @param {number|undefined|null} updatedAt
 * @param {number} [now]
 */
export function isStale(updatedAt, now = Date.now()) {
  return !Number.isFinite(updatedAt) || now - Number(updatedAt) > RATE_STALE_MS;
}

/**
 * @param {number|null|undefined} value
 * @param {string} [locale]
 */
export function formatMoney(value, locale = 'en-US') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Convert a TRY amount into each requested currency that has a usable rate.
 *
 * @param {number} amount
 * @param {Record<string, number>|undefined} rates
 * @param {readonly string[]} codes
 * @param {string} locale
 * @returns {{ code: string, value: number, formatted: string }[]}
 */
export function buildConversions(amount, rates, codes, locale) {
  const conversions = [];
  for (const code of codes) {
    const value = convertAmount(amount, rates, code);
    if (value !== null) conversions.push({ code, value, formatted: formatMoney(value, locale) });
  }
  return conversions;
}

/**
 * @param {{ code: string, formatted: string }[]} conversions
 * @param {string} separator
 */
export function joinConversions(conversions, separator) {
  return conversions.map((item) => `${item.formatted} ${item.code}`).join(separator);
}

/**
 * Human readable age for a timestamp.
 *
 * @param {number|undefined} timestamp
 * @param {number} [now]
 */
export function formatAge(timestamp, now = Date.now(), locale = 'en-US', style = 'long') {
  if (!Number.isFinite(timestamp)) return 'unknown';
  const diff = Math.max(0, now - Number(timestamp));
  const minutes = Math.floor(diff / 60_000);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style });

  if (minutes < 1) return relative.format(0, 'minute');
  if (minutes < 60) return relative.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative.format(-hours, 'hour');
  const days = Math.floor(hours / 24);
  return relative.format(-days, 'day');
}
