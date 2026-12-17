/**
 * Currency codes, names and symbols. Any ISO 4217 code can be converted to;
 * names and symbols come from Intl so they follow the UI language.
 */

import { CURRENCY_SYMBOLS } from './constants.js';

const CODE = /^[A-Z]{3}$/;

// Real currencies Intl knows (excludes test and placeholder codes such as
// XXX and XTS). Every Chrome Convertili supports has this list.
const KNOWN = (() => {
  try {
    return new Set(Intl.supportedValuesOf('currency'));
  } catch {
    return null;
  }
})();

/**
 * A real ISO 4217 code other than TRY (the source currency).
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export function isCurrencyCode(value) {
  return typeof value === 'string' && CODE.test(value) && value !== 'TRY' && (KNOWN?.has(value) ?? true);
}

/** @type {Map<string, Intl.DisplayNames|null>} */
const displayNames = new Map();

/**
 * "Euro", "Avro", "دينار تونسي"… or the code when Intl has no name.
 *
 * @param {string} code
 * @param {string} locale
 */
export function currencyName(code, locale) {
  if (!displayNames.has(locale)) {
    try {
      displayNames.set(locale, new Intl.DisplayNames([locale], { type: 'currency' }));
    } catch {
      displayNames.set(locale, null);
    }
  }
  try {
    return displayNames.get(locale)?.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * A short symbol ("€", "£", "DT"), or '' when it would only repeat the code.
 *
 * @param {string} code
 * @param {string} locale
 */
export function currencySymbol(code, locale) {
  if (CURRENCY_SYMBOLS[code]) return CURRENCY_SYMBOLS[code];
  try {
    const symbol = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0).find((part) => part.type === 'currency')?.value;
    return symbol && symbol !== code ? symbol : '';
  } catch {
    return '';
  }
}
