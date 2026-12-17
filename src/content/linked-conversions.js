import { INTERACTIVE_SELECTOR, linkedPriceBlock } from './selectors.js';
import { UI_CLASS } from './ui.js';

const COMPACT_CLASS = 'convertili-conversion--compact';
// Start measuring slightly before a slot scrolls into view.
const ON_SCREEN_MARGIN = '200px';

/**
 * @typedef {{
 *   element: Element,
 *   slot: HTMLElement,
 *   fallback: string|null,
 *   visible?: boolean,
 * }} LinkedEntry
 */

/**
 * A linked price gets an inert sizing slot in its price area. Its native copy
 * button lives in a separate, fixed layer, aligned with that slot. This keeps
 * buttons out of links without inserting new items into merchant/card grids.
 *
 * Layout runs on every scroll frame, so it only measures slots that an
 * IntersectionObserver reports as near the viewport. Without that API (jsdom)
 * every slot is measured.
 */
export class LinkedConversions {
  /**
   * @param {Document} document
   * @param {string} site
   */
  constructor(document, site) {
    this.document = document;
    this.window = /** @type {Window & typeof globalThis} */ (document.defaultView);
    this.site = site;
    /** @type {Map<HTMLButtonElement, LinkedEntry>} */
    this.entries = new Map();
    /** @type {HTMLElement|null} */
    this.layer = null;
    /** @type {number|null} */
    this.frame = null;
    /** @type {ResizeObserver|null} */
    this.resizeObserver = null;
    /** @type {IntersectionObserver|null} */
    this.intersectionObserver = null;
    /** @type {Set<Element>} */
    this.onScreen = new Set();
    this.schedule = () => this.scheduleLayout();
  }

  /**
   * @param {Element} element
   * @param {HTMLButtonElement} button
   * @param {string|null} [fallback] shorter label to use if this one wraps
   *   and the extra line would be clipped by the card
   * @param {Element|null} [before] put the slot right before this element
   *   instead of in the price block
   */
  add(element, button, fallback = null, before = null) {
    const interactive = element.closest(INTERACTIVE_SELECTOR);
    let block = linkedPriceBlock(element, this.site);
    if (!interactive.contains(block)) block = element;

    const slot = this.document.createElement('convertili-slot');
    slot.classList.add(UI_CLASS);
    slot.classList.toggle(COMPACT_CLASS, button.classList.contains(COMPACT_CLASS));
    slot.textContent = button.textContent;
    slot.setAttribute('aria-hidden', 'true');
    slot.lang = button.lang;
    slot.dir = button.dir;
    if (before) {
      before.before(slot);
    } else if (block === element && block !== interactive) {
      block.after(slot);
    } else {
      block.appendChild(slot);
    }

    this.ensureLayer();
    button.classList.add('convertili-conversion--linked');
    button.style.setProperty('visibility', 'hidden', 'important');
    this.layer.appendChild(button);
    this.entries.set(button, { element, slot, fallback, visible: false });
    this.resizeObserver?.observe(slot);
    this.intersectionObserver?.observe(slot);
    this.scheduleLayout();
    return slot;
  }

  ensureLayer() {
    if (this.layer?.isConnected) return;
    const layer = this.document.createElement('div');
    layer.classList.add(UI_CLASS, 'convertili-layer');
    this.document.body.appendChild(layer);
    this.layer = layer;
    this.window.addEventListener('scroll', this.schedule, true);
    this.window.addEventListener('resize', this.schedule);
    this.document.addEventListener('load', this.schedule, true);
    if (this.window.ResizeObserver) {
      this.resizeObserver = new this.window.ResizeObserver(this.schedule);
      this.resizeObserver.observe(this.document.body);
    }
    if (this.window.IntersectionObserver) {
      this.intersectionObserver = new this.window.IntersectionObserver(
        (records) => {
          for (const record of records) {
            if (record.isIntersecting) this.onScreen.add(record.target);
            else this.onScreen.delete(record.target);
          }
          this.scheduleLayout();
        },
        { rootMargin: ON_SCREEN_MARGIN },
      );
    }
  }

  scheduleLayout() {
    if (!this.layer || this.frame !== null || !this.window.requestAnimationFrame) return;
    this.frame = this.window.requestAnimationFrame(() => {
      this.frame = null;
      this.layout();
    });
  }

  /** @param {HTMLElement} slot */
  isNearViewport(slot) {
    return !this.intersectionObserver || this.onScreen.has(slot);
  }

  layout() {
    // Measure everything before writing styles to avoid repeated layout work.
    /** @type {{ button: HTMLButtonElement, entry: LinkedEntry, rect: DOMRect|null, visible: boolean }[]} */
    const positions = [];
    let relayout = false;
    for (const [button, entry] of this.entries) {
      const { element, slot } = entry;
      if (!element.isConnected || !slot.isConnected) {
        this.remove(button);
        button.remove();
        continue;
      }
      if (!this.isNearViewport(slot)) {
        positions.push({ button, entry, rect: null, visible: false });
        continue;
      }
      const rect = slot.getBoundingClientRect();
      const sourceStyle = this.window.getComputedStyle(element);
      let visible = element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0 &&
        rect.bottom > 0 && rect.top < this.window.innerHeight &&
        rect.right > 0 && rect.left < this.window.innerWidth &&
        sourceStyle.visibility === 'visible' && sourceStyle.opacity !== '0' &&
        this.window.getComputedStyle(slot).visibility === 'visible';

      // Don't let a detached visual button escape an overflow-clipped card or
      // scroll container. A partially clipped slot is hidden until it fits.
      let clipped = false;
      for (let parent = slot.parentElement; visible && !clipped && parent;
        parent = parent.parentElement) {
        const style = this.window.getComputedStyle(parent);
        if (style.opacity === '0' || style.visibility !== 'visible') visible = false;
        if (parent === this.document.body || parent === this.document.documentElement) continue;
        const bounds = parent.getBoundingClientRect();
        if (/(hidden|clip|auto|scroll)/.test(style.overflowX) &&
          (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) clipped = true;
        if (/(hidden|clip|auto|scroll)/.test(style.overflowY) &&
          (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1)) clipped = true;
      }
      if (clipped) {
        visible = false;
        // A label that wrapped onto a second line the card can't show gets
        // its one-line summary instead of disappearing.
        if (entry.fallback && this.lineCount(slot) > 1) {
          this.useFallback(button, entry);
          relayout = true;
        }
      }
      // Respect sticky headers and dialogs that cover the original price.
      // Ignore our layer when looking for the underlying hit target.
      if (visible && this.document.elementsFromPoint) {
        const x = Math.max(0, Math.min(this.window.innerWidth - 1, rect.left + rect.width / 2));
        const y = Math.max(0, Math.min(this.window.innerHeight - 1, rect.top + rect.height / 2));
        const target = this.document.elementsFromPoint(x, y)
          .find((node) => !this.layer.contains(node));
        visible = Boolean(target && slot.closest(INTERACTIVE_SELECTOR)?.contains(target));
      }
      positions.push({ button, entry, rect, visible });
    }
    for (const { button, entry, rect, visible } of positions) {
      if (!rect) {
        // Off-screen: hide once, skip the position writes.
        if (entry.visible) button.style.setProperty('visibility', 'hidden', 'important');
        entry.visible = false;
        continue;
      }
      entry.visible = visible;
      button.style.setProperty('visibility', visible ? 'visible' : 'hidden', 'important');
      button.style.setProperty('left', `${rect.left}px`, 'important');
      button.style.setProperty('top', `${rect.top}px`, 'important');
      button.style.setProperty('width', `${rect.width}px`, 'important');
      button.style.setProperty('height', `${rect.height}px`, 'important');
    }
    if (relayout) this.scheduleLayout();
  }

  /** @param {Element} slot */
  lineCount(slot) {
    const range = this.document.createRange();
    range.selectNodeContents(slot);
    return new Set(Array.from(range.getClientRects(), (line) => Math.round(line.top))).size;
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {LinkedEntry} entry
   */
  useFallback(button, entry) {
    const text = entry.fallback;
    entry.fallback = null;
    entry.slot.classList.add(COMPACT_CLASS);
    entry.slot.textContent = text;
    button.classList.add(COMPACT_CLASS);
    button.dataset.convertiliLabel = text;
    button.textContent = text;
  }

  /** @param {HTMLButtonElement} button */
  isConnected(button) {
    const entry = this.entries.get(button);
    return !entry || (entry.element.isConnected && entry.slot.isConnected);
  }

  /** @param {HTMLButtonElement} button */
  remove(button) {
    const entry = this.entries.get(button);
    if (!entry) return;
    this.resizeObserver?.unobserve(entry.slot);
    this.intersectionObserver?.unobserve(entry.slot);
    this.onScreen.delete(entry.slot);
    entry.slot.remove();
    this.entries.delete(button);
    if (this.entries.size === 0) this.destroy();
  }

  destroy() {
    for (const { slot } of this.entries.values()) slot.remove();
    this.entries.clear();
    this.layer?.remove();
    this.layer = null;
    if (this.frame !== null) this.window.cancelAnimationFrame(this.frame);
    this.frame = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;
    this.onScreen.clear();
    this.window.removeEventListener('scroll', this.schedule, true);
    this.window.removeEventListener('resize', this.schedule);
    this.document.removeEventListener('load', this.schedule, true);
  }
}
