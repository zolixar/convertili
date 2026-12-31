/**
 * Shops keep a second copy of a price for another screen size and hide it. Its
 * conversion has to hide with it, or it shows an amount with no price beside it.
 */

const COLLAPSED_CLASS = 'convertili-collapsed';
// Start measuring slightly before a price scrolls into view.
export const ON_SCREEN_MARGIN = '200px';

/**
 * @param {Element} price
 * @returns {boolean} whether the page hides this price itself or something around it
 */
function isHidden(price) {
  const { defaultView } = price.ownerDocument;
  // `display: contents` has no box of its own, but its text still shows.
  let box = price;
  while (box.parentElement && defaultView.getComputedStyle(box).display === 'contents') box = box.parentElement;
  return box.checkVisibility?.() === false;
}

/**
 * @param {Element} price
 * @param {Element} conversion the conversion of this price, or its slot
 */
export function syncCollapsed(price, conversion) {
  conversion.classList.toggle(COLLAPSED_CLASS, isHidden(price));
}

/**
 * Keeps conversions that sit next to their price in step with it.
 * LinkedConversions does the same for the slots of prices inside links.
 */
export class HiddenPrices {
  /** @param {Document} document */
  constructor(document) {
    this.window = /** @type {Window & typeof globalThis} */ (document.defaultView);
    /** @type {Map<Element, Element>} price → conversion */
    this.conversions = new Map();
    /** @type {IntersectionObserver|null} */
    this.observer = null;
    this.sync = () => {
      for (const [price, conversion] of this.conversions) syncCollapsed(price, conversion);
    };
  }

  /**
   * @param {Element} price
   * @param {Element} conversion
   */
  add(price, conversion) {
    if (this.conversions.size === 0) this.start();
    this.conversions.set(price, conversion);
    syncCollapsed(price, conversion);
    this.observer?.observe(price);
  }

  /** @param {Element} price */
  remove(price) {
    if (!this.conversions.delete(price)) return;
    this.observer?.unobserve(price);
    if (this.conversions.size === 0) this.stop();
  }

  start() {
    // A window width or a tab on the page can show and hide a price.
    this.window.addEventListener('resize', this.sync);
    if (!this.window.IntersectionObserver) return;
    this.observer = new this.window.IntersectionObserver((records) => {
      for (const { target } of records) {
        const conversion = this.conversions.get(target);
        if (conversion) syncCollapsed(target, conversion);
      }
    }, { rootMargin: ON_SCREEN_MARGIN });
  }

  stop() {
    this.conversions.clear();
    this.observer?.disconnect();
    this.observer = null;
    this.window.removeEventListener('resize', this.sync);
  }
}
