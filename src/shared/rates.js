import {
  FALLBACK_RATE_SOURCE,
  RATE_CREDITS,
  RATE_PROVIDER_STALE_MS,
  RATE_SOURCE,
  RATE_STALE_MS,
  STORAGE_KEYS,
} from './constants.js';
import { isCurrencyCode } from './currencies.js';

/**
 * Cached rates as stored in chrome.storage.local.
 *
 * @typedef {{
 *   rates: Record<string, number>,
 *   updatedAt?: number,
 *   providerUpdatedAt?: number,
 *   source: string,
 * }} RateSnapshot
 */

export const RATE_STORAGE_KEYS = Object.freeze([
  STORAGE_KEYS.rates,
  STORAGE_KEYS.ratesUpdatedAt,
  STORAGE_KEYS.ratesProviderUpdatedAt,
  STORAGE_KEYS.ratesSource,
]);

/** @param {unknown} value */
function finiteOrUndefined(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/**
 * Normalize a raw chrome.storage.local snapshot into a RateSnapshot.
 *
 * @param {Record<string, unknown>} [raw]
 * @returns {RateSnapshot}
 */
export function ratesFromStorage(raw = {}) {
  const rates = raw[STORAGE_KEYS.rates];
  const source = raw[STORAGE_KEYS.ratesSource];
  return {
    rates: rates && typeof rates === 'object' ? /** @type {Record<string, number>} */ (rates) : {},
    updatedAt: finiteOrUndefined(raw[STORAGE_KEYS.ratesUpdatedAt]),
    providerUpdatedAt: finiteOrUndefined(raw[STORAGE_KEYS.ratesProviderUpdatedAt]),
    source: typeof source === 'string' ? source : '',
  };
}

/**
 * Apply a chrome.storage.onChanged `local` payload to a snapshot. Returns
 * null when no rate key changed.
 *
 * @param {RateSnapshot} current
 * @param {Record<string, { newValue?: unknown }>} changes
 * @returns {RateSnapshot|null}
 */
export function applyRateChanges(current, changes) {
  if (!RATE_STORAGE_KEYS.some((key) => key in changes)) return null;
  /** @type {Record<string, unknown>} */
  const raw = {
    [STORAGE_KEYS.rates]: current.rates,
    [STORAGE_KEYS.ratesUpdatedAt]: current.updatedAt,
    [STORAGE_KEYS.ratesProviderUpdatedAt]: current.providerUpdatedAt,
    [STORAGE_KEYS.ratesSource]: current.source,
  };
  for (const key of RATE_STORAGE_KEYS) {
    if (key in changes) raw[key] = changes[key].newValue;
  }
  return ratesFromStorage(raw);
}

/**
 * When the rates were published by the provider. Older caches without that
 * timestamp fall back to when they were fetched.
 *
 * @param {RateSnapshot} snapshot
 * @returns {number|undefined}
 */
export function ratesPublishedAt(snapshot) {
  return snapshot.providerUpdatedAt ?? snapshot.updatedAt;
}

/**
 * Who to credit for the rates on screen. Before the first download, that is
 * the primary provider.
 *
 * @param {RateSnapshot} snapshot
 * @returns {{ name: string, url: string }}
 */
export function rateCredit(snapshot) {
  return RATE_CREDITS[snapshot.source] ?? RATE_CREDITS[RATE_SOURCE];
}

/** @param {RateSnapshot} snapshot */
export function hasRates(snapshot) {
  return Object.keys(snapshot.rates).length > 0;
}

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
  for (const [code, value] of Object.entries(data.rates)) {
    const parsed = Number(value);
    if (isCurrencyCode(code) && Number.isFinite(parsed) && parsed > 0) {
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
 * Validate and normalize the fallback provider's response:
 * { "date": "2026-12-16", "try": { "eur": 0.0182, "usd": 0.0195, ... } }
 * (lower-case codes, units of currency per one TRY, crypto included).
 *
 * @param {unknown} payload
 * @returns {{ rates: Record<string, number>, providerUpdatedAt: number, source: string }}
 */
export function normalizeFallbackPayload(payload) {
  const data = /** @type {Record<string, any>} */ (payload ?? {});
  const perTry = data.try;
  if (!perTry || typeof perTry !== 'object') throw new Error('Fallback response has no TRY rates');

  /** @type {Record<string, number>} */
  const rates = {};
  for (const [key, value] of Object.entries(perTry)) {
    const code = key.toUpperCase();
    const parsed = Number(value);
    if (isCurrencyCode(code) && Number.isFinite(parsed) && parsed > 0) rates[code] = 1 / parsed;
  }
  if (Object.keys(rates).length === 0) throw new Error('Fallback response contained no usable rates');

  const published = Date.parse(`${data.date}T00:00:00Z`);
  return {
    rates,
    providerUpdatedAt: Number.isFinite(published) ? published : Date.now(),
    source: FALLBACK_RATE_SOURCE,
  };
}

/**
 * @param {Record<string, number>|undefined} rates
 * @param {string} code
 * @returns {number|null} TRY per one unit of `code`
 */
export function tryPerUnit(rates, code) {
  if (!isCurrencyCode(code)) return null;
  const rate = rates?.[code];
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : null;
}

/**
 * @param {number} amount in TRY
 * @param {Record<string, number>|undefined} rates
 * @param {string} code
 * @param {number} [feePercent] card fee added on top, e.g. 2.5
 * @returns {number|null}
 */
export function convertAmount(amount, rates, code, feePercent = 0) {
  const rate = tryPerUnit(rates, code);
  if (rate === null || !Number.isFinite(amount)) return null;
  return (amount / rate) * (1 + (feePercent > 0 ? feePercent : 0) / 100);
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
 * @param {number|undefined|null} timestamp
 * @param {number} [now]
 * @param {number} [maxAge]
 */
export function isStale(timestamp, now = Date.now(), maxAge = RATE_STALE_MS) {
  return !Number.isFinite(timestamp) || now - Number(timestamp) > maxAge;
}

/**
 * How much of their useful life the rates have left: 1 when just published and
 * checked, 0 once either is stale.
 *
 * @param {RateSnapshot} snapshot
 * @param {number} [now]
 */
export function freshnessLeft(snapshot, now = Date.now()) {
  const left = (timestamp, maxAge) => (Number.isFinite(timestamp) ? 1 - (now - Number(timestamp)) / maxAge : 0);
  return Math.min(1, Math.max(0, Math.min(
    left(snapshot.updatedAt, RATE_STALE_MS),
    left(ratesPublishedAt(snapshot), RATE_PROVIDER_STALE_MS),
  )));
}

/** @type {Map<string, number>} */
const decimalsByCurrency = new Map();

/**
 * Decimals to show for a currency: none for yen or won, two for the rest
 * (dinars officially have three, but shops and banks show two or fewer).
 *
 * @param {string} code
 */
function currencyDecimals(code) {
  let decimals = decimalsByCurrency.get(code);
  if (decimals === undefined) {
    const { maximumFractionDigits } = new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions();
    decimals = Math.min(maximumFractionDigits, 2);
    decimalsByCurrency.set(code, decimals);
  }
  return decimals;
}

/**
 * @param {number|null|undefined} value
 * @param {string} [locale]
 * @param {string} [code] currency of the value; lira when omitted
 */
export function formatMoney(value, locale = 'en-US', code = 'TRY') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const decimals = currencyDecimals(code);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Convert a TRY amount into each requested currency that has a usable rate.
 *
 * @param {number} amount
 * @param {Record<string, number>|undefined} rates
 * @param {readonly string[]} codes
 * @param {string} locale
 * @param {number} [feePercent] card fee added on top
 * @returns {{ code: string, value: number, formatted: string }[]}
 */
export function buildConversions(amount, rates, codes, locale, feePercent = 0) {
  const conversions = [];
  for (const code of codes) {
    const value = convertAmount(amount, rates, code, feePercent);
    if (value !== null) conversions.push({ code, value, formatted: formatMoney(value, locale, code) });
  }
  return conversions;
}

/**
 * "2.5" or "2,5", for "incl. 2.5% card fee".
 *
 * @param {number} feePercent
 * @param {string} [locale]
 */
export function formatFee(feePercent, locale = 'en-US') {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(feePercent);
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
 * @param {string} [locale]
 * @param {Intl.RelativeTimeFormatStyle} [style]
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

/**
 * An age in a few characters ("2h", "3d"), for places with no room for words.
 *
 * @param {number|undefined} timestamp
 * @param {number} [now]
 * @param {string} [locale]
 */
export function formatShortAge(timestamp, now = Date.now(), locale = 'en-US') {
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.floor(Math.max(0, now - Number(timestamp)) / 60_000);
  const [value, unit] = minutes < 60 ? [minutes, 'minute']
    : minutes < 24 * 60 ? [Math.floor(minutes / 60), 'hour']
      : [Math.floor(minutes / (24 * 60)), 'day'];
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' }).format(value);
}
