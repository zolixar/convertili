import {
  MAX_CONVERTIBLE_PRICE,
  MAX_PRICE_TEXT_LENGTH,
  MIN_CONVERTIBLE_PRICE,
} from './constants.js';
import { isCurrencyCode } from './currencies.js';

// Unicode letter boundaries ensure glued tokens ("1.234,50TL", "TL1.234,50")
// match while words containing Turkish letters next to "tl" do not. TRY counts
// only in capitals: "Try 30 days free" is English, not a price.
export const CURRENCY_TOKEN = /₺|(?<!\p{L})(?:[Tt][Ll]|TRY)(?!\p{L})/u;

// A discount badge next to a price: "%20 1.299 TL" or "1.299 TL 20%". Written
// tight and clear of other digits, so it can never bite into the price.
const PERCENTAGE = /%(?:100|\d{1,2})(?![\d.,])|(?<![\d.,])(?:100|\d{1,2})%(?!\d)/g;

// Candidate numeric tokens. Deliberately includes spaces so Turkish
// "49 999 TL" is treated as one number, but excludes letters so a second
// price in the same element is detected as a separate token.
const NUMBER_CANDIDATE = /\d[\d.,\u00A0\u202F\u2007\u2009 ]*\d|\d/g;

const SKIP_PATTERNS = [
  /(?<![\p{L}])(?:taksit\p{L}*|aylık|peşin\p{L}*|vade\p{L}*|kredi\p{L}*|bonus\p{L}*|puan\p{L}*)(?![\p{L}])/iu,
  /\d+\s*(?:soru|cevap|adet|stok|gün|ay|yıl|kişi)(?![\p{L}])/iu,
  /\d{2}:\d{2}|bugün|güncelleme|takip/iu,
  /(?:TL|TRY|₺)\s*\/|\/\s*(?:lt|kg|adet|metre|m2|m²|gr|ml)(?![\p{L}])/iu,
];

/**
 * Normalize text without destroying the information needed to parse numbers.
 *
 * @param {unknown} value
 */
export function normalizePriceText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u00A0\u202F\u2007\u2009]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {unknown} value
 */
export function hasCurrencyToken(value) {
  return CURRENCY_TOKEN.test(normalizePriceText(value));
}

/**
 * Extract all numeric-looking tokens from a text.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function amountTokens(value) {
  const normalized = normalizePriceText(value);
  return (normalized.match(NUMBER_CANDIDATE) ?? [])
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && /\d/.test(token));
}

/**
 * Parse a single numeric token using Turkish conventions while also accepting
 * common international conventions.
 *
 * Rules:
 * - "1.234,50" -> 1234.5 (dot thousands, comma decimals)
 * - "1,234.56" -> 1234.56 (comma thousands, dot decimals)
 * - "1.299"    -> 1299     (dot thousands, 3 digits)
 * - "1.29"     -> 1.29     (dot decimal, 1-2 digits)
 * - "12,345"   -> 12345    (comma thousands, 3 digits)
 * - "12,34"    -> 12.34    (comma decimal)
 * - "49 999"   -> 49999
 * - "1.299 ,90" -> 1299.9  (decimals in an element of their own)
 *
 * Digits that do not form one well-grouped number ("2 1.299", or two prices
 * glued together) give null: no conversion is better than a wrong one.
 *
 * @param {string} token
 * @returns {number|null}
 */
export function parseAmountToken(token) {
  const spaced = String(token)
    .replace(/[^\d.,\s]/g, '')
    .replace(/\s+(?=[.,]\d)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!/\d/.test(spaced)) return null;
  // A space may only separate thousands.
  if (spaced.includes(' ') && !/^\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?$/.test(spaced)) return null;
  const value = spaced.replaceAll(' ', '');

  if (value.includes('.') && value.includes(',')) {
    // Whichever separator comes last is the decimal separator.
    const decimal = value.lastIndexOf(',') > value.lastIndexOf('.') ? ',' : '.';
    const index = value.lastIndexOf(decimal);
    const groups = value.slice(0, index).split(decimal === ',' ? '.' : ',');
    const decimals = value.slice(index + 1);
    if (!isThousandsGrouping(groups) || decimals.length > 3) return null;
    return toFiniteNumber(`${groups.join('')}.${decimals}`);
  }

  const separator = value.includes(',') ? ',' : value.includes('.') ? '.' : '';
  if (!separator) return toFiniteNumber(value);

  const parts = value.split(separator);
  if (parts.length === 2) {
    const [integer, decimals] = parts;
    if (!integer || !decimals || decimals.length > 3) return null;
    // "1.299" / "12,345" are thousands; "1.29" / "1234.567" are decimals.
    if (decimals.length === 3 && isThousandsGrouping(parts)) {
      return toFiniteNumber(`${integer}${decimals}`);
    }
    return toFiniteNumber(`${integer}.${decimals}`);
  }

  if (isThousandsGrouping(parts)) return toFiniteNumber(parts.join(''));

  // Tolerate "1.234.56" as 1234.56, but reject other ambiguous groupings.
  const last = parts.pop();
  if (separator === '.' && last.length <= 2 && isThousandsGrouping(parts)) {
    return toFiniteNumber(`${parts.join('')}.${last}`);
  }

  return null;
}

/**
 * "1.234.567" style grouping: a 1-3 digit head without a leading zero
 * followed by 3-digit groups.
 *
 * @param {string[]} parts
 */
function isThousandsGrouping(parts) {
  return parts.every((part, index) =>
    index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith('0') : part.length === 3,
  );
}

/**
 * @param {string} value
 */
function toFiniteNumber(value) {
  if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Parse a price from structured data (JSON-LD, Open Graph, microdata). Shop
 * platforms often print the database's decimals, as in "899.0000".
 *
 * @param {unknown} value
 * @returns {number|null}
 */
export function parseSchemaPrice(value) {
  const text = String(value ?? '').trim();
  const price = /^\d+\.\d{4,}$/.test(text) ? Number(text) : parseAmountToken(text);
  return price !== null && price > 0 ? price : null;
}

/**
 * Whether the text names a currency other than the lira ("$100", "100 EUR").
 *
 * @param {string} text
 */
function hasForeignCurrency(text) {
  return /(?!₺)\p{Sc}/u.test(text) ||
    (text.toUpperCase().match(/(?<!\p{L})[A-Z]{3}(?!\p{L})/gu) ?? []).some(isCurrencyCode);
}

/**
 * Parse a Turkish Lira amount from user input or a selection. The currency is
 * optional, but an amount in another currency is not a lira amount.
 *
 * @param {unknown} text
 * @returns {number|null}
 */
export function parseAmountInput(text) {
  const normalized = normalizePriceText(text);
  if (!normalized) return null;
  if (!hasCurrencyToken(normalized) && hasForeignCurrency(normalized)) return null;
  const tokens = amountTokens(normalized);
  if (tokens.length !== 1) return null;
  const parsed = parseAmountToken(tokens[0]);
  return parsed !== null && parsed > 0 ? parsed : null;
}

/**
 * Extract exactly one TL price from an element's text. Texts with multiple
 * amounts (e.g. a container holding both selling and old price) are rejected
 * rather than concatenated into a nonsense number.
 *
 * @param {unknown} text
 * @returns {number|null}
 */
export function extractPrice(text) {
  const normalized = normalizePriceText(text);
  if (!normalized || normalized.length > MAX_PRICE_TEXT_LENGTH) return null;
  if (!hasCurrencyToken(normalized)) return null;

  const withoutDiscount = normalized.replace(PERCENTAGE, ' ');
  // A percentage that could not be told apart may be glued to the price.
  if (withoutDiscount.includes('%')) return null;

  const tokens = amountTokens(withoutDiscount);
  if (tokens.length !== 1) return null;

  const parsed = parseAmountToken(tokens[0]);
  if (parsed === null) return null;
  if (parsed < MIN_CONVERTIBLE_PRICE || parsed > MAX_CONVERTIBLE_PRICE) return null;

  return parsed;
}

/**
 * Filter out installments, unit prices, dates and other non-product prices.
 *
 * @param {unknown} text
 * @param {string} [site]
 */
export function shouldSkipPrice(text, site = '') {
  const normalized = normalizePriceText(text);
  if (!normalized) return true;
  if (SKIP_PATTERNS.some((pattern) => pattern.test(normalized))) return true;
  if (site === 'akakce' && (normalized.includes('/') || /fiyat alarm/i.test(normalized))) {
    return true;
  }
  return false;
}
