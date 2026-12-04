import { SCAN_DEBOUNCE_MS, STORAGE_KEYS } from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { findProductPriceFromJsonLd } from '../shared/json-ld.js';
import { buildConversions, isStale } from '../shared/rates.js';
import { applySettingsChanges, settingsFromStorage } from '../shared/settings.js';
import { PriceConverter } from './converter.js';
import { JsonLdPanel } from './jsonld-panel.js';
import { selectorForSite } from './selectors.js';

/**
 * Start the content runtime for a supported site or an on-demand generic page.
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
  /** @type {Record<string, number>} */
  let rates = {};
  /** @type {number|undefined} */
  let ratesUpdatedAt;
  let jsonLdDismissedSignature = '';
  let jsonLdSignature = '';
  let observer = null;
  let scanTimer = null;
  let ratesRequest = null;
  let applyScheduled = false;
  let visibleScanPending = false;

  const i18n = createTranslator(detectLocale());
  const locale = i18n.locale;

  try {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
      chrome.storage.local.get([STORAGE_KEYS.rates, STORAGE_KEYS.ratesUpdatedAt]),
    ]);
    settings = settingsFromStorage(sync);
    rates = local[STORAGE_KEYS.rates] ?? {};
    ratesUpdatedAt = local[STORAGE_KEYS.ratesUpdatedAt];
  } catch (error) {
    console.warn('Convertili: could not load settings', error);
  }

  const converter = new PriceConverter({
    document,
    site: siteId,
    settings,
    rates,
    ratesUpdatedAt,
    locale,
  });
  const jsonLdPanel = new JsonLdPanel({ document, translator: i18n });
  apply();
  installStorageListener();
  installMessageListener();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !converter?.active || !visibleScanPending) return;
    visibleScanPending = false;
    scheduleScan();
  });

  function installMessageListener() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== 'site:status') return false;
      sendResponse({
        ok: true,
        site: siteId,
        enabled: settings.enabled,
        active: converter.active,
      });
      return false;
    });
  }

  function apply() {
    converter.setSettings(settings);

    if (settings.enabled && settings.currencies.length > 0) {
      if (!converter.active) converter.enable();
      startObserver();
      if (Object.keys(rates).length === 0 || isStale(ratesUpdatedAt)) {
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
  // declares a TRY Product price in JSON-LD.
  function updateJsonLdFallback() {
    if (!converter.active || converter.conversionCount > 0) return hideJsonLdPanel();

    const product = findProductPriceFromJsonLd(document);
    if (!product) return hideJsonLdPanel();

    const conversions = buildConversions(product.price, rates, settings.currencies, locale);
    if (conversions.length === 0) return hideJsonLdPanel();

    const signature = JSON.stringify({
      price: product.price,
      name: product.name ?? '',
      conversions,
    });
    if (jsonLdDismissedSignature === signature) return hideJsonLdPanel();
    if (jsonLdSignature === signature && jsonLdPanel.element?.isConnected) return;

    jsonLdSignature = signature;
    jsonLdPanel.render({
      product,
      conversions,
      onDismiss: () => {
        jsonLdDismissedSignature = signature;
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
        ? mutation.target
        : mutation.target.parentElement;
      return !element?.closest(
        '.convertili-conversion, convertili-slot, .convertili-layer, [data-convertili-live], .convertili-jsonld-panel',
      );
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
        if (converter.states.has(mutation.target) || isPriceNode(mutation.target)) {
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
        if (element.closest('.convertili-conversion')) continue;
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
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (!converter.active) return;
      if (document.hidden) {
        visibleScanPending = true;
        return;
      }
      converter.scan();
      updateJsonLdFallback();
    }, SCAN_DEBOUNCE_MS);
  }

  function installStorageListener() {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        const ratesChange = changes[STORAGE_KEYS.rates];
        const updatedChange = changes[STORAGE_KEYS.ratesUpdatedAt];
        if (!ratesChange && !updatedChange) return;
        if (ratesChange) rates = ratesChange.newValue ?? {};
        if (updatedChange) ratesUpdatedAt = updatedChange.newValue;
        converter.setRates(rates, ratesUpdatedAt);
        updateJsonLdFallback();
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

  async function requestRates() {
    if (ratesRequest) return ratesRequest;
    ratesRequest = (async () => {
      try {
        const response = await chrome.runtime.sendMessage({ type: 'rates:ensure' });
        if (response?.ok) {
          const local = await chrome.storage.local.get([
            STORAGE_KEYS.rates,
            STORAGE_KEYS.ratesUpdatedAt,
          ]);
          const nextRates = local[STORAGE_KEYS.rates] ?? {};
          if (Object.keys(nextRates).length > 0) {
            rates = nextRates;
            ratesUpdatedAt = local[STORAGE_KEYS.ratesUpdatedAt];
            converter.setRates(rates, ratesUpdatedAt);
            updateJsonLdFallback();
          }
        }
      } catch (error) {
        console.warn('Convertili: could not refresh rates', error);
      }
    })();
    try {
      await ratesRequest;
    } finally {
      ratesRequest = null;
    }
  }
}
