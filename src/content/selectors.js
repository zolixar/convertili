import { UI_SELECTOR } from './ui.js';

/**
 * Site-specific price selectors. Keep only "final selling price" elements:
 * crossed-out original prices are intentionally not converted because they
 * duplicate the effective price and confuse the result.
 */

const TRENDYOL_SELECTORS = [
  // Product cards and product detail
  '.price-container span.discounted',
  '.price-wrapper .discounted',
  '.discounted',
  '.normal-price .price-container span',
  '[data-testid="normal-price"] .price-container span',
  '.current-price-current',
  '.current-price__current',
  '.seller-store-product-card-price',
  '.product-price',
  '[data-testid="selling-price"]',
  '[data-testid="discount-price"]',
  '.selling-price',
  '.discount-price',

  // TY Plus pricing
  '.ty-plus-price-discounted-price',
  '.ty-plus-price-value',
  '.ty-plus-price-content .ty-plus-price-discounted-price',
  '[data-testid="ty-plus-price"] .ty-plus-price-discounted-price',

  // Basket / order summary
  '.basket-product-price-text',
  '.summary-item .price-container .price',
  '.order-total .price',
  '.savings-price',
  // In favorites, "original" is the effective basket price; "discounted"
  // is the crossed-out amount underneath it.
  '.basket-price-original span',
  '.order-header .price',
  '.payment-info .price',
  '.total-amount-text .price',
  '.info-item-value .price',
  '.order-detail .price',
  '.order-summary .price',
  '.campaign-price-content .new-price',
];

const AKAKCE_SELECTORS = ['.pt_v8', '.pt_v9', '.pb_v8'];

const SAHIBINDEN_SELECTORS = [
  // Listing detail
  '.classifiedPriceValue',
  '.classified-price-wrapper',
  // Search results and favorites. The "Teklif ver" dialog also has a
  // .classified-price-container, but its price is in <b>, not <span>.
  '.classified-price-container span',
  '.searchResultsPriceValue span',
  '.favorite-feature-price-position',
];

// Used only when the user explicitly chooses "Convert this page" on a site
// that is not part of the built-in list. The parser still requires a single
// TL amount, so broad selectors do not convert arbitrary numbers.
const GENERIC_SELECTORS = [
  '.price',
  '.fiyat',
  '.product-price',
  '.product-price__price',
  '.product__price',
  '.product__price--current',
  '.product-single__price',
  '.price-current',
  '.price__current',
  '.current-price',
  '.price-value',
  '.price-box .price',
  '.product-info .price',
  '.product-summary .price',
  '.product-card__price',
  '.card-price',
  '.listing-price',
  '.productPrice',
  '.product-price-value',
  '.pdp-price',
  '.woocommerce-Price-amount',
  '.price ins',
  '.price .amount',
  '.amount',
  '.money',
  '[itemprop="price"]',
  '[data-price]',
];

const SELECTORS_BY_SITE = Object.freeze({
  trendyol: TRENDYOL_SELECTORS,
  akakce: AKAKCE_SELECTORS,
  sahibinden: SAHIBINDEN_SELECTORS,
  generic: GENERIC_SELECTORS,
});

export const INTERACTIVE_SELECTOR = 'a, button, [role="button"]';
// Conversions go after the whole price block. Sahibinden's search result
// container keeps its line from wrapping, so a badge inside it runs into the
// next column.
export const PRICE_BLOCK_SELECTOR =
  '.price-container, .price-wrapper, .product-price, .classified-price-container';
export const COMPACT_CONTAINER_SELECTOR = [
  // Trendyol
  '.product-card', '.product-card-wrapper', '.favorites-product-list', '.price-info-area',
  '[data-testid="product-card"]', '.product-card-item',
  // Akakce merchant grid, favorites, and home page product lists
  '.p_w_v9', '.pl_v9', 'ul[id^="Hpl_"]', 'ul[id^="PL_Hpl_"]',
  // Sahibinden search results: the price column is too narrow for every currency
  '#searchResultsTable',
].join(', ');

// Place the visual slot inside the price area, preserving the product/seller
// list's direct children and the order of original/discounted prices.
const LINKED_PRICE_BLOCKS = {
  // `.ty-plus-price` is a fixed-height, overflow-hidden row: a slot inside it
  // is clipped, so Plus prices place it under the whole Plus price block.
  trendyol: [
    '.price-info-area',
    '.sanitized-basket-price-wrapper',
    '.basket-price-display',
    '.sanitized-ty-plus-price-wrapper',
  ],
  akakce: ['.pb_v8'],
};

/**
 * @param {Element} element a matched price element inside a link or button
 * @param {string} site
 * @returns {Element} where the linked conversion's sizing slot belongs
 */
export function linkedPriceBlock(element, site) {
  for (const selector of LINKED_PRICE_BLOCKS[site] ?? []) {
    const block = element.closest(selector);
    if (block) return block;
  }
  return element.closest(PRICE_BLOCK_SELECTOR) ?? element;
}

/**
 * Text of a price element without Convertili's own UI or site metadata.
 *
 * @param {Element} element
 * @param {string} site
 * @returns {string}
 */
export function priceText(element, site) {
  const copy = element.cloneNode(true);
  copy.querySelectorAll(UI_SELECTOR).forEach((node) => node.remove());
  if (site === 'akakce' && element.matches('.pt_v8, .pt_v9')) {
    // The nested offer count (+13 FİYAT) is metadata, not a second price.
    copy.querySelectorAll(':scope > span').forEach((node) => node.remove());
  }
  return copy.textContent ?? '';
}

/**
 * @param {string} site
 * @returns {string} a combined selector, or '' for an unknown site
 */
export function selectorForSite(site) {
  return (SELECTORS_BY_SITE[site] ?? []).join(',');
}
