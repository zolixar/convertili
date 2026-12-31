import { UI_SELECTOR } from './ui.js';

/**
 * Site-specific price selectors. Keep only "final selling price" elements:
 * crossed-out original prices are intentionally not converted because they
 * duplicate the effective price and confuse the result.
 */

const TRENDYOL_SELECTORS = [
  // Search and category cards (data-testid markup, 2026): the single price,
  // the sale price of a discount, and the basket-promotion price. Crossed-out
  // strikethrough-price and Plus member prices are siblings, not matches.
  '[data-testid="single-price"] [data-testid="price-section"]',
  '[data-testid="discounted-price"] [data-testid="sale-price"]',
  '[data-testid="basket-promo-price-wrapper"] [data-testid="price-value"]',

  // Older product cards and product detail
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

// Hepsiburada hashes its class names per build, so prefer data-test-id.
const HEPSIBURADA_SELECTORS = [
  // Search, category and campaign listings. The crossed-out originalPrice
  // is a sibling, not a match.
  '[data-test-id^="final-price-"]',
  // Product detail buy box: the first child is the effective price; the
  // crossed-out prev-price and the "see earnings" amounts come after it.
  '[data-test-id="default-price"] > div:first-child',
];

// N11 (December 2026). Crossed-out .old-price/.oldPrice are siblings. Other
// sellers' offers on product pages sit in fixed-height carousel cards that a
// conversion would reflow, so they are left alone.
const N11_SELECTORS = [
  '.price-area .price-currency', // search and category cards
  '.product-card__detail-prices-price', // deal cards
  '.price-wrapper .newPrice ins', // product page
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
  hepsiburada: HEPSIBURADA_SELECTORS,
  n11: N11_SELECTORS,
  akakce: AKAKCE_SELECTORS,
  sahibinden: SAHIBINDEN_SELECTORS,
  generic: GENERIC_SELECTORS,
});

export const INTERACTIVE_SELECTOR = 'a, button, [role="button"]';
// Conversions go after the whole price block. Sahibinden's search result
// container keeps its line from wrapping, so a badge inside it runs into the
// next column.
export const PRICE_BLOCK_SELECTOR = [
  '.price-container', '.price-wrapper', '.product-price', '.classified-price-container',
  // Hepsiburada detail: keep the effective and crossed-out prices together.
  '[data-test-id="default-price"]',
].join(', ');
export const COMPACT_CONTAINER_SELECTOR = [
  // Trendyol
  '.product-card', '.product-card-wrapper', '.favorites-product-list', '.price-info-area',
  '[data-testid="product-card"]', '.product-card-item',
  // Akakce merchant grid, favorites, and home page product lists
  '.p_w_v9', '.pl_v9', 'ul[id^="Hpl_"]', 'ul[id^="PL_Hpl_"]',
  // Sahibinden search results: the price column is too narrow for every currency
  '#searchResultsTable',
  // N11 search cards
  'a.product-item',
  // Hepsiburada listings and sponsored carousels (hashed suffixes vary)
  'li[class^="productListContent"]', 'article[class^="productCard-module_article"]',
  'article[class^="horizontalProductCard-module_article"]',
].join(', ');

// Place the visual slot inside the price area, preserving the product/seller
// list's direct children and the order of original/discounted prices.
const LINKED_PRICE_BLOCKS = {
  // `.ty-plus-price` is a fixed-height, overflow-hidden row: a slot inside it
  // is clipped, so Plus prices place it under the whole Plus price block.
  trendyol: [
    // 2026 cards: below every price row, including the Plus strip.
    '[data-testid="price-div"]',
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
 * Where a site's fixed-height price box can't take a conversion, the
 * conversion goes right before another element instead. A `floating` one sits
 * on top of what comes before that element and takes no room of its own.
 *
 * @typedef {{ before: Element, floating: boolean }} ChipAnchor
 * @type {Readonly<Record<string, (price: Element) => ChipAnchor|null>>}
 */
const CHIP_ANCHORS = Object.freeze({
  // The listing price box is a 40px, overflow-hidden add-to-cart control:
  // anything added inside it squeezes the final price out of view.
  hepsiburada: (price) => {
    const box = price.closest('[data-test-id^="add-to-cart-button"]');
    return box && { before: box, floating: false };
  },
  // Cards on the home page and in lists have a fixed height. A card with a line
  // under its price (shipping or a unit price) is full, and one more line
  // pushes that text past the edge. The picture above the title is the only
  // spare room. The title is a <b> on the home page and an <h3> in lists.
  akakce: (price) => {
    const below = price.nextElementSibling;
    if (below?.localName !== 'b') return null;
    const title = price.parentElement.querySelector(':scope > b, :scope > h3');
    return title === below ? null : { before: title, floating: true };
  },
});

/**
 * @param {Element} element a matched price element
 * @param {string} site
 * @returns {ChipAnchor|null} the element the conversion must precede, if any
 */
export function chipAnchor(element, site) {
  return CHIP_ANCHORS[site]?.(element) ?? null;
}

// Akakce's search rows have a fixed height and their offers hang from the
// bottom edge, so whatever a conversion adds lifts every offer toward the
// title, rating and brand line above.
const HANGING_OFFERS = Object.freeze({
  akakce: { offers: '.p_w_v9', row: 'li', above: '.w_v8 > *' },
});

/**
 * @param {Element} slot a linked conversion's sizing slot
 * @param {string} site
 * @returns {{ offers: Element, above: Element[] }|null} the offers the slot
 *   lifts and the elements they must stay clear of
 */
export function hangingOffers(slot, site) {
  const layout = HANGING_OFFERS[site];
  const offers = layout && slot.closest(layout.offers);
  const row = offers?.closest(layout.row);
  return row ? { offers, above: Array.from(row.querySelectorAll(layout.above)) } : null;
}

const CROSSED_OUT_SELECTOR = 'del, s, strike';
// Shops put line-through on the price or on a wrapper close to it.
const MAX_STRIKE_DEPTH = 3;

/**
 * Whether a price is shown crossed out: the old price of a discount. Built-in
 * shops leave those out by selector; other shops need this check.
 *
 * @param {Element} element
 */
export function isCrossedOut(element) {
  if (element.closest(CROSSED_OUT_SELECTOR)) return true;
  const window = element.ownerDocument.defaultView;
  for (let node = element, depth = 0; node && depth <= MAX_STRIKE_DEPTH; node = node.parentElement, depth += 1) {
    const style = window.getComputedStyle(node);
    if (/line-through/.test(style.textDecorationLine || style.textDecoration || '')) return true;
  }
  return false;
}

/**
 * Text of a price element without Convertili's own UI, crossed-out prices on
 * generic pages, or site metadata.
 *
 * @param {Element} element
 * @param {string} site
 * @returns {string}
 */
export function priceText(element, site) {
  const copy = /** @type {Element} */ (element.cloneNode(true));
  copy.querySelectorAll(UI_SELECTOR).forEach((node) => node.remove());
  if (site === 'generic') copy.querySelectorAll(CROSSED_OUT_SELECTOR).forEach((node) => node.remove());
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
