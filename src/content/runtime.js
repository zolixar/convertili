import { MESSAGES, SCAN_DEBOUNCE_MS, SCAN_MAX_WAIT_MS, STORAGE_KEYS } from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { findProductPriceFromJsonLd } from '../shared/json-ld.js';
import { findProductPriceFromMeta } from '../shared/meta-price.js';
import {
  RATE_STORAGE_KEYS,
  applyRateChanges,
  buildConversions,
  formatFee,
  hasRates,
  isStale,
  ratesFromStorage,
  ratesPublishedAt,
} from '../shared/rates.js';
import { applySettingsChanges, settingsFromStorage } from '../shared/settings.js';
import { PriceConverter } from './converter.js';
import { JsonLdPanel } from './jsonld-panel.js';
import { selectorForSite } from './selectors.js';
import { TAKEOVER_EVENT, UI_SELECTOR } from './ui.js';

/**
 * After an extension update or reload, tabs that were already open keep the
 * old copy of this script, cut off from the extension.
 *
 * @param {unknown} error
 */
function isContextInvalidated(error) {
  return /context invalidated/i.test(error instanceof Error ? error.message : '');
}

/**
 * Start the content runtime for a supported site or an on-demand generic
 * page. It replaces any copy already running in the page, so a price never
 * gets two conversions.
 *
 * @param {string} siteId
 */
export async function startContent(siteId) {
  if (!document.body) {
    document.addEventListener('DOMContentLoaded', () => startContent(siteId), { once: true });
    return;
  }

  const selector = selectorForSite(siteId);
  if (!selector) return;

  let settings = settingsFromStorage({});
  let snapshot = ratesFromStorage({});
  let dismissedProduct = '';
  let jsonLdSignature = '';
  let observer = null;
  let scanTimer = null;
  let scanDeadline = 0;
  let ratesRequest = null;
  let applyScheduled = false;
  let visibleScanPending = false;
  let stopped = false;
  let stop = () => {};

  document.dispatchEvent(new document.defaultView.CustomEvent(TAKEOVER_EVENT));
  // Copies from before TAKEOVER_EVENT existed cannot clean up after themselves.
  for (const node of document.querySelectorAll(UI_SELECTOR)) node.remove();
  document.addEventListener(TAKEOVER_EVENT, () => {
    stopped = true;
    stop();
  }, { once: true });

  const i18n = createTranslator(detectLocale());
  const locale = i18n.locale;

  try {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
      chrome.storage.local.get([...RATE_STORAGE_KEYS]),
    ]);
    settings = settingsFromStorage(sync);
    snapshot = ratesFromStorage(local);
  } catch (error) {
    if (!isContextInvalidated(error)) console.warn('Convertili: could not load settings', error);
  }
  if (stopped) return;

  const converter = new PriceConverter({
    document,
    site: siteId,
    settings,
    rates: snapshot.rates,
    ratesPublishedAt: ratesPublishedAt(snapshot),
    locale,
  });
  const jsonLdPanel = new JsonLdPanel({ document, translator: i18n });
  stop = () => {
    stopObserver();
    converter.disable();
    hideJsonLdPanel();
  };
  apply();
  installStorageListener();
  installMessageListener();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !converter.active || !visibleScanPending) return;
    visibleScanPending = false;
    scheduleScan();
  });

  function installMessageListener() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (stopped || message?.type !== MESSAGES.siteStatus) return false;
      // Counts only; never page content. The popup uses them for status and
      // for the "Report a problem" diagnostics.
      sendResponse({
        ok: true,
        site: siteId,
        enabled: settings.enabled,
        active: converter.active,
        candidates: document.querySelectorAll(selector).length,
        conversions: converter.conversionCount,
        fallbackPanel: Boolean(jsonLdPanel.element?.isConnected),
      });
      return false;
    });
  }

  function apply() {
    if (stopped) return;
    converter.setSettings(settings);

    if (settings.enabled && settings.currencies.length > 0) {
      if (!converter.active) converter.enable();
      startObserver();
      if (!hasRates(snapshot) || isStale(snapshot.updatedAt)) {
        void requestRates();
      }
    } else {
      stopObserver();
      converter.disable();
    }

    updateJsonLdFallback();
  }

  function hideJsonLdPanel() {
    jsonLdPanel.remove();
    jsonLdSignature = '';
  }

  // Show a floating panel only when no on-page price matched but the page
  // declares a TRY product price in JSON-LD, Open Graph tags or microdata.
  function updateJsonLdFallback() {
    if (!converter.active || converter.conversionCount > 0) return hideJsonLdPanel();

    const product = findProductPriceFromJsonLd(document) ?? findProductPriceFromMeta(document);
    if (!product) return hideJsonLdPanel();

    const conversions = buildConversions(
      product.price, snapshot.rates, settings.currencies, locale, settings.feePercent,
    );
    if (conversions.length === 0) return hideJsonLdPanel();

    // Dismissed means dismissed: new rates or settings must not bring it back.
    const productKey = JSON.stringify([product.price, product.name ?? '']);
    if (dismissedProduct === productKey) return hideJsonLdPanel();

    const signature = JSON.stringify({
      price: product.price,
      name: product.name ?? '',
      conversions,
      accent: settings.accent,
    });
    if (jsonLdSignature === signature && jsonLdPanel.element?.isConnected) return;

    jsonLdSignature = signature;
    jsonLdPanel.render({
      product,
      conversions,
      note: settings.feePercent > 0
        ? i18n.t('conversion.fee', { fee: formatFee(settings.feePercent, locale) })
        : '',
      accent: settings.accent,
      onDismiss: () => {
        dismissedProduct = productKey;
        jsonLdSignature = '';
      },
    });
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(onMutations);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open'],
    });
  }

  function stopObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
  }

  /**
   * @param {MutationRecord[]} mutations
   */
  function onMutations(mutations) {
    const hostMutations = mutations.filter((mutation) => {
      const element = mutation.target.nodeType === Node.ELEMENT_NODE
        ? /** @type {Element} */ (mutation.target)
        : mutation.target.parentElement;
      return !element?.closest(UI_SELECTOR);
    });
    if (hostMutations.length === 0) return;
    // Even non-price content (banners, expanded details) can move linked slots.
    converter.linked.scheduleLayout();

    // Detect removed or detached tracked price nodes even when their selector
    // depended on an ancestor that they are no longer attached to.
    for (const [tracked, state] of converter.states) {
      if (
        !tracked.isConnected ||
        !state.span.isConnected ||
        !converter.linked.isConnected(state.span)
      ) {
        scheduleScan();
        return;
      }
    }

    for (const mutation of hostMutations) {
      if (mutation.type === 'attributes') {
        const target = /** @type {Element} */ (mutation.target);
        if (converter.states.has(target) || isPriceNode(target)) {
          scheduleScan();
          return;
        }
        continue;
      }
      if (mutation.type === 'characterData') {
        const element = mutation.target.parentElement;
        if (element && isPriceNode(element)) {
          scheduleScan();
          return;
        }
        continue;
      }

      if (mutation.target.nodeType === Node.ELEMENT_NODE) {
        const target = /** @type {Element} */ (mutation.target);
        if (
          target !== document.body &&
          target !== document.documentElement &&
          isPriceNode(target)
        ) {
          scheduleScan();
          return;
        }
      }

      for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const element = /** @type {Element} */ (node);
        if (element.closest(UI_SELECTOR)) continue;
        if (isPriceNode(element)) {
          scheduleScan();
          return;
        }
      }
    }
  }

  /**
   * True when the element is, sits inside, or contains a price element.
   *
   * @param {Element} element
   */
  function isPriceNode(element) {
    return Boolean(element.closest(selector) || element.querySelector(selector));
  }

  function scheduleScan() {
    const now = Date.now();
    if (scanTimer) clearTimeout(scanTimer);
    else scanDeadline = now + SCAN_MAX_WAIT_MS;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (!converter.active) return;
      if (document.hidden) {
        visibleScanPending = true;
        return;
      }
      converter.scan();
      updateJsonLdFallback();
    }, Math.max(0, Math.min(SCAN_DEBOUNCE_MS, scanDeadline - now)));
  }

  function installStorageListener() {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        const next = applyRateChanges(snapshot, changes);
        if (next) setSnapshot(next);
        return;
      }

      if (areaName !== 'sync') return;
      const next = applySettingsChanges(settings, changes);
      if (!next) return;
      settings = next;

      if (applyScheduled) return;
      applyScheduled = true;
      queueMicrotask(() => {
        applyScheduled = false;
        apply();
      });
    });
  }

  /** @param {import('../shared/rates.js').RateSnapshot} next */
  function setSnapshot(next) {
    snapshot = next;
    converter.setRates(snapshot.rates, ratesPublishedAt(snapshot));
    updateJsonLdFallback();
  }

  async function requestRates() {
    if (ratesRequest) return ratesRequest;
    ratesRequest = (async () => {
      try {
        const response = await chrome.runtime.sendMessage({ type: MESSAGES.ensureRates });
        if (response?.ok) {
          const next = ratesFromStorage(await chrome.storage.local.get([...RATE_STORAGE_KEYS]));
          if (hasRates(next)) setSnapshot(next);
        }
      } catch (error) {
        if (!isContextInvalidated(error)) console.warn('Convertili: could not refresh rates', error);
      }
    })();
    try {
      await ratesRequest;
    } finally {
      ratesRequest = null;
    }
  }
}
