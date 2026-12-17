/**
 * Product prices that pages publish as metadata rather than JSON-LD:
 * Open Graph product tags and schema.org microdata. Only TRY prices count.
 */

import { parseAmountToken } from './price-parser.js';

const TRY = /^\s*(?:TRY|TL)\s*$/i;

/**
 * @param {Document} document
 * @param {string} property
 */
function metaContent(document, property) {
  const meta = document.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  return meta?.getAttribute('content') ?? null;
}

/** @param {string|null|undefined} raw */
function parsePrice(raw) {
  if (!raw) return null;
  const price = parseAmountToken(String(raw).trim());
  return price !== null && price > 0 ? price : null;
}

/**
 * @param {Document} document
 * @returns {{ price: number, currency: 'TRY', name?: string }|null}
 */
export function findProductPriceFromMeta(document) {
  // Open Graph / Facebook product tags.
  const ogCurrency = metaContent(document, 'product:price:currency') ?? metaContent(document, 'og:price:currency');
  const ogPrice = parsePrice(metaContent(document, 'product:price:amount') ?? metaContent(document, 'og:price:amount'));
  if (ogPrice !== null && TRY.test(ogCurrency ?? '')) {
    const name = metaContent(document, 'og:title') ?? undefined;
    return { price: ogPrice, currency: 'TRY', ...(name ? { name } : {}) };
  }

  // schema.org microdata: itemprop="price" next to itemprop="priceCurrency".
  for (const element of document.querySelectorAll('[itemprop="price"]')) {
    const scope = element.closest('[itemscope]') ?? document.body;
    const currencyElement = scope?.querySelector('[itemprop="priceCurrency"]');
    const currency = currencyElement?.getAttribute('content') ?? currencyElement?.textContent ?? '';
    if (!TRY.test(currency)) continue;
    const price = parsePrice(element.getAttribute('content') ?? element.textContent);
    if (price === null) continue;
    const product = element.closest('[itemtype*="schema.org/Product"]');
    const name = product?.querySelector('[itemprop="name"]')?.getAttribute('content')
      ?? product?.querySelector('[itemprop="name"]')?.textContent?.trim();
    return { price, currency: 'TRY', ...(name ? { name } : {}) };
  }
  return null;
}
