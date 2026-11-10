import { parseAmountToken } from './price-parser.js';

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function typesOf(value) {
  if (!value || typeof value !== 'object') return [];
  const type = /** @type {Record<string, unknown>} */ (value)['@type'];
  if (typeof type === 'string') return [type];
  if (Array.isArray(type)) return type.filter((item) => typeof item === 'string');
  return [];
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function nameOf(value) {
  if (!value || typeof value !== 'object') return undefined;
  const name = /** @type {Record<string, unknown>} */ (value).name;
  if (typeof name === 'string') return name;
  if (name && typeof name === 'object') {
    const text = /** @type {Record<string, unknown>} */ (name)['@value'];
    if (typeof text === 'string') return text;
  }
  return undefined;
}

/**
 * @param {unknown} offers
 * @param {string|undefined} productName
 * @returns {{ price: number, currency: string, name?: string }|null}
 */
function priceFromOffers(offers, productName) {
  const list = Array.isArray(offers) ? offers : [offers];

  for (const offer of list) {
    if (!offer || typeof offer !== 'object') continue;
    const record = /** @type {Record<string, unknown>} */ (offer);
    const currency = typeof record.priceCurrency === 'string'
      ? record.priceCurrency.trim().toUpperCase()
      : '';

    if (currency === 'TRY' || currency === 'TL') {
      const rawPrice =
        record.price ?? record.lowPrice ?? record.highPrice ?? record.value;
      if (rawPrice !== undefined && rawPrice !== null) {
        const price = parseAmountToken(String(rawPrice));
        if (price !== null && price > 0) {
          return { price, currency: 'TRY', name: productName };
        }
      }
    }

    // Support Offer -> priceSpecification and AggregateOffer -> offers nesting,
    // provided the outer offer did not specify a non-TRY currency.
    if (!currency || currency === 'TRY' || currency === 'TL') {
      const nested = record.priceSpecification ?? record.offers;
      if (nested) {
        const found = priceFromOffers(nested, productName);
        if (found) return found;
      }
    }
  }

  return null;
}

/**
 * Find a Product offer priced in TRY in the page's JSON-LD.
 *
 * @param {Document} document
 * @returns {{ price: number, currency: string, name?: string }|null}
 */
export function findProductPriceFromJsonLd(document) {
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  let found = null;

  /**
   * @param {unknown} value
   */
  function visit(value) {
    if (found || value === null || value === undefined) return;

    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }

    if (typeof value !== 'object') return;
    const record = /** @type {Record<string, unknown>} */ (value);

    if (typesOf(record).some((type) => type.toLowerCase() === 'product')) {
      const offerData = record.offers ?? record.priceSpecification;
      if (offerData) {
        found = priceFromOffers(offerData, nameOf(record));
        if (found) return;
      }
    }

    for (const key of ['@graph', 'mainEntity', 'itemListElement', 'item', 'hasVariant']) {
      if (key in record) visit(record[key]);
    }
  }

  for (const script of scripts) {
    const text = script.textContent?.trim();
    if (!text) continue;
    try {
      visit(JSON.parse(text));
    } catch {
      // Ignore malformed JSON-LD blocks; pages often have unrelated scripts.
    }
  }

  return found;
}
