import { MAX_PRICE_TEXT_LENGTH } from '../shared/constants.js';
import {
  extractPrice,
  hasCurrencyToken,
  normalizePriceText,
  shouldSkipPrice,
} from '../shared/price-parser.js';
import { createTranslator } from '../shared/i18n.js';
import { buildConversions, formatAge, formatFee, joinConversions } from '../shared/rates.js';
import { copyToClipboard } from './clipboard.js';
import { HiddenPrices } from './hidden-prices.js';
import { LinkedConversions } from './linked-conversions.js';
import {
  COMPACT_CONTAINER_SELECTOR,
  INTERACTIVE_SELECTOR,
  PRICE_BLOCK_SELECTOR,
  chipAnchor,
  isCrossedOut,
  priceText,
  selectorForSite,
} from './selectors.js';
import { isDarkSurface } from './theme.js';
import { findTextPriceElements } from './text-prices.js';
import { ANNOUNCE_CLEAR_MS, COPY_FEEDBACK_MS, UI_CLASS, UI_DARK_CLASS, applyAccent } from './ui.js';

const LIVE_REGION_SELECTOR = '[data-convertili-live]';
const FLOATING_CLASS = 'convertili-floating';

/**
 * DOM-level converter. Intentionally has no chrome.* dependency so it can be
 * exercised directly with jsdom in unit tests.
 */
export class PriceConverter {
  /**
   * @param {{
   *   document: Document,
   *   site: string,
   *   settings: { enabled: boolean, currencies: string[], displayMode?: string, feePercent?: number, accent?: string },
   *   rates: Record<string, number>,
   *   ratesPublishedAt?: number,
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
    this.ratesPublishedAt = options.ratesPublishedAt;
    this.i18n = createTranslator(options.locale ?? 'en-US');
    this.locale = this.i18n.locale;
    this.rtl = this.i18n.rtl;
    this.t = this.i18n.t;
    this.copyText = options.copyText ?? ((text) => copyToClipboard(this.document, text));
    this.now = options.now ?? (() => Date.now());
    this.selector = selectorForSite(this.site);

    this.active = false;
    this.states = new Map();
    this.spans = new Set();
    this.linked = new LinkedConversions(this.document, this.site);
    this.hidden = new HiddenPrices(this.document);
    this.liveRegion = null;
    this.liveTimer = null;
    this.copyTimers = new WeakMap();
    /** Background darkness per element, reset on every scan. */
    this.surfaces = new Map();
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

  /**
   * @param {{ enabled: boolean, currencies: string[], displayMode?: string, feePercent?: number, accent?: string }} settings
   */
  setSettings(settings) {
    const prev = this.settings;
    this.settings = settings;
    if (!this.active) return;
    // A colour changes no text and no size, so the chips stay where they are.
    for (const span of this.spans) applyAccent(span, settings.accent);
    const same =
      prev &&
      prev.enabled === settings.enabled &&
      prev.displayMode === settings.displayMode &&
      (prev.feePercent ?? 0) === (settings.feePercent ?? 0) &&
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
      this.ratesPublishedAt === updatedAt &&
      prevKeys.length === nextKeys.length &&
      nextKeys.every((key) => prevRates[key] === nextRates[key]);
    this.rates = nextRates;
    this.ratesPublishedAt = updatedAt;
    if (this.active && !same) this.rerender();
  }

  /**
   * Scan the document and upsert conversions. Safe to call repeatedly.
   * @returns {number} number of conversions currently rendered
   */
  scan() {
    if (!this.active) return this.spans.size;
    if (!this.selector || this.settings.currencies.length === 0) return this.spans.size;

    this.surfaces = new Map();
    const candidates = this.candidates();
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

    this.hidden.sync();
    this.linked.scheduleLayout();
    return this.spans.size;
  }

  /**
   * Elements to convert: the site's price selectors, plus, on generic pages
   * where none of them holds a TL price, prices found in the page text.
   *
   * @returns {Element[]}
   */
  candidates() {
    const all = Array.from(this.document.querySelectorAll(this.selector));
    if (this.site !== 'generic') return all;
    const matched = all.filter((element) => !isCrossedOut(element));
    const holdsPrice = matched.some((element) =>
      !this.hasMatchedDescendant(element) && extractPrice(normalizePriceText(priceText(element, this.site))) !== null);
    return holdsPrice ? matched : [...matched, ...findTextPriceElements(this.document, { site: this.site })];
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

    const conversions = buildConversions(
      price, this.rates, this.settings.currencies, this.locale, this.settings.feePercent ?? 0,
    );
    if (conversions.length === 0) return;

    this.insert(element, text, conversions);
  }

  /**
   * @param {Element} element
   * @param {string} text
   * @param {{ code: string, value: number, formatted: string }[]} conversions
   */
  insert(element, text, conversions) {
    // Some sites need the conversion right before a given element (see
    // chipAnchor). Otherwise linked prices get a slot plus a detached button
    // (see LinkedConversions), and unlinked prices insert after the price
    // block so a discounted/original pair stays together.
    const { before = null, floating = false } = chipAnchor(element, this.site) ?? {};
    const interactive = (before?.parentElement ?? element).closest(INTERACTIVE_SELECTOR);
    const anchor = before ?? interactive ?? element.closest(PRICE_BLOCK_SELECTOR) ?? element;
    if (!anchor.parentNode) return;

    // A floating conversion covers part of the card, so it stays on one line.
    const compact = floating ||
      (this.settings.displayMode !== 'full' && Boolean(element.closest(COMPACT_CONTAINER_SELECTOR)));
    const label = joinConversions(conversions, ' | ');
    const button = this.document.createElement('button');
    button.type = 'button';
    button.classList.add(UI_CLASS, 'convertili-conversion');
    button.classList.toggle('convertili-conversion--compact', compact);
    button.classList.toggle(UI_DARK_CLASS, isDarkSurface(element, this.surfaces));
    applyAccent(button, this.settings.accent);
    button.dataset.convertiliLabel = this.displayText(conversions, compact);
    button.textContent = button.dataset.convertiliLabel;
    button.lang = this.locale;
    button.dir = this.rtl ? 'rtl' : 'ltr';
    button.setAttribute('aria-label', this.withFee(this.t('conversion.aria', { prices: label })));
    button.title = this.titleFor(label);

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      void this.handleCopy(button, conversions);
    });

    if (interactive) {
      const summary = this.displayText(conversions, true);
      const fallback = summary === button.dataset.convertiliLabel ? null : summary;
      const slot = this.linked.add(element, button, fallback, before);
      slot.classList.toggle(FLOATING_CLASS, floating);
    } else if (before) {
      button.classList.toggle(FLOATING_CLASS, floating);
      before.before(button);
    } else {
      anchor.after(button);
    }
    if (!interactive) this.hidden.add(element, button);
    this.states.set(element, { text, span: button });
    this.spans.add(button);
  }

  /**
   * @param {{ formatted: string, code: string }[]} conversions
   * @param {boolean} compact
   */
  displayText(conversions, compact) {
    if (!compact || conversions.length === 1) return `(≈ ${joinConversions(conversions, ' · ')})`;
    const [first] = conversions;
    return `(≈ ${first.formatted} ${first.code} +${conversions.length - 1})`;
  }

  /**
   * @param {string} label
   */
  titleFor(label) {
    if (!Number.isFinite(this.ratesPublishedAt)) return this.withFee(label);
    return this.withFee(this.t('conversion.ratesTitle', {
      prices: label,
      age: formatAge(this.ratesPublishedAt, this.now(), this.locale),
    }));
  }

  /**
   * Say when a card fee is included, so a marked-up amount is never mistaken
   * for the plain rate.
   *
   * @param {string} text
   */
  withFee(text) {
    const fee = this.settings.feePercent ?? 0;
    return fee > 0 ? `${text} · ${this.t('conversion.fee', { fee: formatFee(fee, this.locale) })}` : text;
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {{ code: string, value: number, formatted: string }[]} conversions
   */
  async handleCopy(button, conversions) {
    const text = joinConversions(conversions, ' | ');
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
    }, COPY_FEEDBACK_MS);
    this.copyTimers.set(button, timer);
  }

  ensureLiveRegion() {
    if (this.liveRegion?.isConnected) return;
    const existing = this.document.querySelector(LIVE_REGION_SELECTOR);
    if (existing) {
      this.liveRegion = existing;
      return;
    }
    const region = this.document.createElement('div');
    region.classList.add(UI_CLASS, 'convertili-sr-only');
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
    }, ANNOUNCE_CLEAR_MS);
  }

  /**
   * @param {Element} element
   */
  removeState(element) {
    const state = this.states.get(element);
    if (!state) return;
    this.linked.remove(state.span);
    this.hidden.remove(element);
    state.span.remove();
    this.spans.delete(state.span);
    this.states.delete(element);
  }

  removeAll() {
    this.linked.destroy();
    this.hidden.stop();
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
