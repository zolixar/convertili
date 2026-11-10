import { MAX_CONVERTIBLE_PRICE, MAX_PRICE_TEXT_LENGTH } from './constants.js';

// Unicode letter boundaries ensure glued tokens ("1.234,50TL", "TL1.234,50")
// match while words containing Turkish letters next to "tl"/"try" do not.
const CURRENCY_TOKEN = /(?:₺|(?<![\p{L}])(?:TL|TRY)(?![\p{L}]))/iu;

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
 *
 * @param {string} token
 * @returns {number|null}
 */
export function parseAmountToken(token) {
  let value = String(token)
    .trim()
    .replace(/[\s\u00A0\u202F\u2007\u2009]/g, '')
    .replace(/[^\d.,]/g, '');

  if (!value || !/\d/.test(value)) return null;

  const dotCount = (value.match(/\./g) ?? []).length;
  const commaCount = (value.match(/,/g) ?? []).length;

  if (dotCount > 0 && commaCount > 0) {
    const lastDot = value.lastIndexOf('.');
    const lastComma = value.lastIndexOf(',');

    if (lastComma > lastDot) {
      // Comma is the decimal separator.
      value = value.replace(/\./g, '');
      const commaIndex = value.lastIndexOf(',');
      value = `${value.slice(0, commaIndex).replace(/,/g, '')}.${value.slice(commaIndex + 1)}`;
    } else {
      // Dot is the decimal separator.
      value = value.replace(/,/g, '');
      const dotIndex = value.lastIndexOf('.');
      value = `${value.slice(0, dotIndex).replace(/\./g, '')}.${value.slice(dotIndex + 1)}`;
    }
    return toFiniteNumber(value);
  }

  if (commaCount > 0) {
    if (commaCount === 1) {
      const [integer, decimals] = value.split(',');
      if (!integer || !decimals) return null;
      if (decimals.length <= 2) return toFiniteNumber(`${integer}.${decimals}`);
      if (decimals.length === 3 && integer.length <= 3 && !integer.startsWith('0')) {
        return toFiniteNumber(`${integer}${decimals}`);
      }
      if (decimals.length > 3) return null;
      return toFiniteNumber(`${integer}.${decimals}`);
    }

    const parts = value.split(',');
    if (
      parts.every((part, index) =>
        index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith('0') : part.length === 3,
      )
    ) {
      return toFiniteNumber(parts.join(''));
    }
    return null;
  }

  if (dotCount > 0) {
    if (dotCount === 1) {
      const [integer, decimals] = value.split('.');
      if (!integer || !decimals) return null;
      if (decimals.length <= 2) return toFiniteNumber(`${integer}.${decimals}`);
      if (decimals.length === 3 && integer.length <= 3 && !integer.startsWith('0')) {
        return toFiniteNumber(`${integer}${decimals}`);
      }
      if (decimals.length > 3) return null;
      return toFiniteNumber(`${integer}.${decimals}`);
    }

    const parts = value.split('.');
    if (
      parts.every((part, index) =>
        index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith('0') : part.length === 3,
      )
    ) {
      return toFiniteNumber(parts.join(''));
    }

    // Tolerate "1.234.56" as 1234.56, but reject other ambiguous groupings.
    const last = parts.pop();
    if (
      last &&
      last.length <= 2 &&
      parts.every((part, index) =>
        index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith('0') : part.length === 3,
      )
    ) {
      return toFiniteNumber(`${parts.join('')}.${last}`);
    }

    return null;
  }

  return toFiniteNumber(value);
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
 * Parse an amount from user input or a known price element.
 *
 * @param {unknown} text
 * @returns {number|null}
 */
export function parseAmountInput(text) {
  const normalized = normalizePriceText(text);
  if (!normalized) return null;
  const tokens = amountTokens(normalized);
  if (tokens.length !== 1) return null;
  const parsed = parseAmountToken(tokens[0]);
  if (parsed === null || parsed <= 0) return null;
  return parsed;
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

  const tokens = amountTokens(normalized);
  if (tokens.length !== 1) return null;

  const parsed = parseAmountToken(tokens[0]);
  if (parsed === null || !Number.isFinite(parsed)) return null;
  if (parsed < 1 || parsed > MAX_CONVERTIBLE_PRICE) return null;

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
