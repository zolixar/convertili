import { MAX_PRICE_TEXT_LENGTH } from '../shared/constants.js';
import {
  extractPrice,
  hasCurrencyToken,
  normalizePriceText,
  shouldSkipPrice,
} from '../shared/price-parser.js';
import { createTranslator } from '../shared/i18n.js';
import { convertAmount, formatAge, formatMoney } from '../shared/rates.js';
import { LinkedConversions } from './linked-conversions.js';
import {
  COMPACT_CONTAINER_SELECTOR,
  INTERACTIVE_SELECTOR,
  PRICE_BLOCK_SELECTOR,
  priceText,
  selectorForSite,
} from './selectors.js';

const LIVE_REGION_SELECTOR = '[data-convertili-live]';

/**
 * DOM-level converter. Intentionally has no chrome.* dependency so it can be
 * exercised directly with jsdom in unit tests.
 */
export class PriceConverter {
  /**
   * @param {{
   *   document: Document,
   *   site: string,
   *   settings: { enabled: boolean, currencies: string[], displayMode?: string },
   *   rates: Record<string, number>,
   *   ratesUpdatedAt?: number,
   *   locale?: string,
   *   copyText?: (text: string) => Promise<boolean>,
   *   now?: () => number,
   * }} options
   */
  constructor(options) {
    this.document = options.document;
    this.site = options.site;
    this.settings = options.settings;
    this.rates = options.rates ?? {};
    this.ratesUpdatedAt = options.ratesUpdatedAt;
    this.i18n = createTranslator(options.locale ?? 'en-US');
    this.locale = this.i18n.locale;
    this.rtl = this.i18n.rtl;
    this.t = this.i18n.t;
    this.copyText = options.copyText ?? ((text) => this.defaultCopy(text));
    this.now = options.now ?? (() => Date.now());
    this.selector = selectorForSite(this.site);

    this.active = false;
    this.states = new Map();
    this.spans = new Set();
    this.linked = new LinkedConversions(this.document, this.site);
    this.liveRegion = null;
    this.liveTimer = null;
    this.copyTimers = new WeakMap();
    this.scans = 0;
  }

  /** @returns {boolean} */
  enable() {
    if (!this.selector) return false;
    this.active = true;
    this.ensureLiveRegion();
    this.scan();
    return true;
  }

  disable() {
    this.active = false;
    this.removeAll();
  }

  destroy() {
    this.disable();
  }

  /**
   * @param {{ enabled: boolean, currencies: string[], displayMode?: string }} settings
   */
  setSettings(settings) {
    const prev = this.settings;
    this.settings = settings;
    if (!this.active) return;
    const same =
      prev &&
      prev.enabled === settings.enabled &&
      prev.displayMode === settings.displayMode &&
      prev.currencies.length === settings.currencies.length &&
      prev.currencies.every((code, index) => code === settings.currencies[index]);
    if (!same) this.rerender();
  }

  /**
   * @param {Record<string, number>} rates
   * @param {number|undefined} updatedAt
   */
  setRates(rates, updatedAt) {
    const nextRates = rates ?? {};
    const prevRates = this.rates ?? {};
    const prevKeys = Object.keys(prevRates);
    const nextKeys = Object.keys(nextRates);
    const same =
      this.ratesUpdatedAt === updatedAt &&
      prevKeys.length === nextKeys.length &&
      nextKeys.every((key) => prevRates[key] === nextRates[key]);
    this.rates = nextRates;
    this.ratesUpdatedAt = updatedAt;
    if (this.active && !same) this.rerender();
  }

  /**
   * Scan the document and upsert conversions. Safe to call repeatedly.
   * @returns {number} number of conversions currently rendered
   */
  scan() {
    if (!this.active) return this.spans.size;
    if (!this.selector || this.settings.currencies.length === 0) return this.spans.size;

    const candidates = Array.from(this.document.querySelectorAll(this.selector));
    const matched = new Set(candidates);
    for (const [element, state] of this.states) {
      if (!matched.has(element) || !state.span.isConnected ||
        !this.linked.isConnected(state.span) || this.hasMatchedDescendant(element)) {
        this.removeState(element);
      }
    }

    for (const element of candidates) {
      if (this.hasMatchedDescendant(element)) continue;
      this.processElement(element);
    }

    this.scans += 1;
    this.linked.scheduleLayout();
    return this.spans.size;
  }

  /**
   * Prefer the innermost matching node. Containers that also match a selector
   * (for example .product-price around .current-price-current) must not each
   * create their own conversion.
   *
   * @param {Element} element
   */
  hasMatchedDescendant(element) {
    return element.querySelector(this.selector) !== null;
  }

  /**
   * @param {Element} element
   */
  processElement(element) {
    const text = normalizePriceText(priceText(element, this.site));
    const state = this.states.get(element);
    if (state && state.text !== text) this.removeState(element);
    if (!text || text.length < 3 || text.length > MAX_PRICE_TEXT_LENGTH) return;
    if (!hasCurrencyToken(text)) return;
    if (shouldSkipPrice(text, this.site)) return;

    const price = extractPrice(text);
    if (price === null) return;

    if (state && state.text === text && state.span.isConnected) return;

    const conversions = this.buildConversions(price);
    if (conversions.length === 0) return;

    this.insert(element, text, conversions);
  }

  /**
   * @param {number} price
   */
  buildConversions(price) {
    const conversions = [];
    for (const code of this.settings.currencies) {
      const value = convertAmount(price, this.rates, code);
      if (value === null) continue;
      conversions.push({
        code,
        value,
        formatted: formatMoney(value, this.locale),
      });
    }
    return conversions;
  }

  /**
   * @param {Element} element
   * @param {string} text
   * @param {{ code: string, value: number, formatted: string }[]} conversions
   */
  insert(element, text, conversions) {
    const anchor = this.findAnchor(element);
    const parent = anchor?.parentNode;
    if (!anchor || !parent) return false;

    const compact =
      this.settings.displayMode !== 'full' && Boolean(element.closest(COMPACT_CONTAINER_SELECTOR));
    const label = conversions.map((item) => `${item.formatted} ${item.code}`).join(' | ');
    const button = this.document.createElement('button');
    button.type = 'button';
    button.className = `convertili-conversion${compact ? ' convertili-conversion--compact' : ''}`;
    button.dataset.convertiliLabel = this.displayText(conversions, compact);
    button.textContent = button.dataset.convertiliLabel;
    button.lang = this.locale;
    button.dir = this.rtl ? 'rtl' : 'ltr';
    button.setAttribute('aria-label', this.t('conversion.aria', { prices: label }));
    button.title = this.titleFor(label);

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      void this.handleCopy(button, conversions);
    });

    if (element.closest(INTERACTIVE_SELECTOR)) {
      this.linked.add(element, button);
    } else {
      parent.insertBefore(button, anchor.nextSibling);
    }
    this.states.set(element, { text, span: button, conversions });
    this.spans.add(button);
    return true;
  }

  /**
   * Unlinked prices keep their original/discounted pair together. Linked
   * prices use a local inert slot and a separate native copy button.
   *
   * @param {Element} element
   */
  findAnchor(element) {
    const interactive = element.closest(INTERACTIVE_SELECTOR);
    if (interactive) return interactive;

    // Keep a discounted/original price pair together: insert after the price
    // block instead of between its two spans.
    return element.closest(PRICE_BLOCK_SELECTOR) ?? element;
  }

  /**
   * @param {{ formatted: string, code: string }[]} conversions
   * @param {boolean} compact
   */
  displayText(conversions, compact) {
    if (conversions.length === 0) return '';
    const joined = conversions
      .map((item) => `${item.formatted} ${item.code}`)
      .join(' · ');
    if (!compact) return `(≈ ${joined})`;
    if (conversions.length === 1) {
      return `(≈ ${conversions[0].formatted} ${conversions[0].code})`;
    }
    return `(≈ ${conversions[0].formatted} ${conversions[0].code} +${conversions.length - 1})`;
  }

  /**
   * @param {string} label
   */
  titleFor(label) {
    if (!Number.isFinite(this.ratesUpdatedAt)) return label;
    return this.t('conversion.ratesTitle', {
      prices: label,
      age: formatAge(this.ratesUpdatedAt, this.now(), this.locale),
    });
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {{ code: string, value: number, formatted: string }[]} conversions
   */
  async handleCopy(button, conversions) {
    const text = conversions.map((item) => `${item.formatted} ${item.code}`).join(' | ');
    const copied = await this.copyText(text);

    if (!copied) {
      this.announce(this.t('conversion.copyFailed'));
      return;
    }

    this.announce(this.t('conversion.copyAnnounce', { prices: text }));
    const original = button.dataset.convertiliLabel ?? button.textContent ?? '';
    const previousTimer = this.copyTimers.get(button);
    if (previousTimer) clearTimeout(previousTimer);

    button.classList.add('convertili-conversion--copied');
    button.textContent = this.t('conversion.copied');

    const timer = setTimeout(() => {
      if (!button.isConnected) return;
      button.textContent = original;
      button.classList.remove('convertili-conversion--copied');
    }, 1200);
    this.copyTimers.set(button, timer);
  }

  /**
   * @param {string} text
   */
  async defaultCopy(text) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to the legacy path.
    }

    try {
      const textarea = this.document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0';
      this.document.body.appendChild(textarea);
      textarea.select();
      const ok = this.document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }

  ensureLiveRegion() {
    if (this.liveRegion?.isConnected) return;
    const existing = this.document.querySelector(LIVE_REGION_SELECTOR);
    if (existing) {
      this.liveRegion = existing;
      return;
    }
    const region = this.document.createElement('div');
    region.className = 'convertili-sr-only';
    region.dataset.convertiliLive = '';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    this.document.body.appendChild(region);
    this.liveRegion = region;
  }

  /**
   * @param {string} message
   */
  announce(message) {
    this.ensureLiveRegion();
    if (!this.liveRegion) return;
    this.liveRegion.textContent = message;
    if (this.liveTimer) clearTimeout(this.liveTimer);
    this.liveTimer = setTimeout(() => {
      if (this.liveRegion) this.liveRegion.textContent = '';
    }, 2500);
  }

  /**
   * @param {Element} element
   */
  removeState(element) {
    const state = this.states.get(element);
    if (!state) return;
    this.linked.remove(state.span);
    state.span.remove();
    this.spans.delete(state.span);
    this.states.delete(element);
  }

  removeAll() {
    this.linked.destroy();
    for (const span of this.spans) span.remove();
    this.spans.clear();
    this.states.clear();
    if (this.liveRegion) {
      this.liveRegion.remove();
      this.liveRegion = null;
    }
    if (this.liveTimer) {
      clearTimeout(this.liveTimer);
      this.liveTimer = null;
    }
  }

  rerender() {
    if (!this.active) return;
    this.removeAll();
    this.ensureLiveRegion();
    this.scan();
  }

  /** @returns {number} */
  get conversionCount() {
    return this.spans.size;
  }
}
