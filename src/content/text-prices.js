/**
 * Last-resort price detection for generic pages: find "₺" / "TL" / "TRY"
 * in the page text and climb to the smallest element that holds exactly one
 * amount (prices are often split, as in `1.299<sup>,90</sup> TL`). Runs only
 * when no known price selector produced a conversion, and only on pages the
 * user chose to convert.
 */

import { extractPrice, normalizePriceText, shouldSkipPrice } from '../shared/price-parser.js';
import { priceText } from './selectors.js';
import { UI_SELECTOR } from './ui.js';

const CURRENCY_HINT = /₺|(?<!\p{L})(?:TL|TRY)(?!\p{L})/iu;
// Never treat these as prices: code, form fields, hidden or editable content.
const IGNORED = [
  'script', 'style', 'noscript', 'template', 'textarea', 'input', 'select', 'option', 'code', 'pre',
  'svg', '[contenteditable]', '[hidden]', '[aria-hidden="true"]', 'head', 'title', UI_SELECTOR,
].join(', ');
// A price element is short; anything longer is a sentence or a container.
const MAX_PRICE_TEXT = 60;
const MAX_CLIMB = 3;

/**
 * @param {Document} document
 * @param {{ site?: string, limit?: number }} [options]
 * @returns {Element[]} innermost elements that each hold one TL price
 */
export function findTextPriceElements(document, { site = 'generic', limit = 200 } = {}) {
  if (!document.body) return [];
  const window = document.defaultView;
  const walker = document.createTreeWalker(document.body, window.NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (CURRENCY_HINT.test(node.nodeValue ?? '')
      ? window.NodeFilter.FILTER_ACCEPT
      : window.NodeFilter.FILTER_SKIP),
  });

  /** @type {Set<Element>} */
  const found = new Set();
  for (let node = walker.nextNode(); node && found.size < limit; node = walker.nextNode()) {
    let element = node.parentElement;
    if (!element || element.closest(IGNORED)) continue;
    for (let depth = 0; element && depth <= MAX_CLIMB; depth += 1, element = element.parentElement) {
      // Without our own UI: a linked price holds its conversion's slot.
      const text = normalizePriceText(priceText(element, site));
      if (text.length > MAX_PRICE_TEXT) break;
      if (extractPrice(text) !== null) {
        if (!shouldSkipPrice(text, site)) found.add(element);
        break;
      }
    }
  }
  // Keep the innermost match when a container and its child both qualify.
  return [...found].filter((element) => ![...found].some((other) => other !== element && element.contains(other)));
}
