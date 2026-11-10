import { SCAN_DEBOUNCE_MS, STORAGE_KEYS } from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { findProductPriceFromJsonLd } from '../shared/json-ld.js';
import { convertAmount, formatMoney, isStale } from '../shared/rates.js';
import {
  settingsFromStorage,
  settingsToStorage,
} from '../shared/settings.js';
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
  let converter = null;
  let jsonLdPanel = null;
  let jsonLdDismissedSignature = '';
  let jsonLdSignature = '';
  let observer = null;
  let scanTimer = null;
  let ratesRequest = null;
  let applyScheduled = false;
  let visibleScanPending = false;

  const i18n = createTranslator(detectLocale());
  const locale = i18n.locale;

  await loadStored();
  converter = new PriceConverter({
    document,
    site: siteId,
    settings,
    rates,
    ratesUpdatedAt,
    locale,
  });
  jsonLdPanel = new JsonLdPanel({
    document,
    translator: i18n,
  });
  apply();
  installStorageListener();
  installMessageListener();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !converter?.active) return;
    if (visibleScanPending) {
      visibleScanPending = false;
      scheduleScan();
    }
  });

  async function loadStored() {
    try {
      const [sync, local] = await Promise.all([
        chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
        chrome.storage.local.get([
          STORAGE_KEYS.rates,
          STORAGE_KEYS.ratesUpdatedAt,
        ]),
      ]);
      settings = settingsFromStorage(sync);
      rates = local[STORAGE_KEYS.rates] ?? {};
      ratesUpdatedAt = local[STORAGE_KEYS.ratesUpdatedAt];
    } catch (error) {
      console.warn('Convertili: could not load settings', error);
    }
  }

  function installMessageListener() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== 'site:status') return false;
      sendResponse({
        ok: true,
        site: siteId,
        enabled: settings.enabled,
        active: converter?.active === true,
      });
      return false;
    });
  }

  function shouldRun() {
    return (
      settings.enabled &&
      settings.currencies.length > 0
    );
  }

  function apply() {
    if (!converter) return;

    converter.setSettings(settings);

    if (shouldRun()) {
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

  function updateJsonLdFallback() {
    if (!jsonLdPanel) return;

    if (!converter?.active || converter.conversionCount > 0) {
      jsonLdPanel.remove();
      jsonLdSignature = '';
      return;
    }

    const product = findProductPriceFromJsonLd(document);
    if (!product) {
      jsonLdPanel.remove();
      jsonLdSignature = '';
      return;
    }

    const conversions = settings.currencies
      .map((code) => {
        const value = convertAmount(product.price, rates, code);
        return value === null
          ? null
          : { code, formatted: formatMoney(value, locale) };
      })
      .filter(Boolean);

    if (conversions.length === 0) {
      jsonLdPanel.remove();
      jsonLdSignature = '';
      return;
    }

    const signature = JSON.stringify({
      price: product.price,
      name: product.name ?? '',
      conversions,
    });
    if (jsonLdDismissedSignature === signature) {
      jsonLdPanel.remove();
      jsonLdSignature = '';
      return;
    }
    if (jsonLdSignature === signature && jsonLdPanel.element?.isConnected) {
      return;
    }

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
    converter?.linked.scheduleLayout();

    // Detect removed or detached tracked price nodes even when their selector
    // depended on an ancestor that they are no longer attached to.
    if (converter) {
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
    }

    for (const mutation of hostMutations) {
      if (mutation.type === 'attributes') {
        if (converter?.states.has(mutation.target) || isPriceNode(mutation.target)) {
          scheduleScan();
          return;
        }
        continue;
      }
      if (mutation.type === 'characterData') {
        const element = mutation.target.parentElement;
        if (element && !element.closest('.convertili-conversion') && isPriceNode(element)) {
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
   * @param {Element} element
   */
  function isPriceContainer(element) {
    return element.matches(selector) || Boolean(element.closest(selector));
  }

  /**
   * @param {Element} element
   */
  function isPriceNode(element) {
    return isPriceContainer(element) || Boolean(element.querySelector(selector));
  }

  function scheduleScan() {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (!converter?.active) return;
      if (document.hidden) {
        scheduleScanAfterVisible();
        return;
      }
      converter.scan();
      updateJsonLdFallback();
    }, SCAN_DEBOUNCE_MS);
  }

  function scheduleScanAfterVisible() {
    visibleScanPending = true;
  }

  function installStorageListener() {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        let ratesChanged = false;
        if (STORAGE_KEYS.rates in changes) {
          rates = changes[STORAGE_KEYS.rates].newValue ?? {};
          ratesChanged = true;
        }
        if (STORAGE_KEYS.ratesUpdatedAt in changes) {
          ratesUpdatedAt = changes[STORAGE_KEYS.ratesUpdatedAt].newValue;
          ratesChanged = true;
        }
        if (ratesChanged && converter) {
          converter.setRates(rates, ratesUpdatedAt);
          updateJsonLdFallback();
        }
        return;
      }

      if (areaName !== 'sync') return;

      const relevant =
        STORAGE_KEYS.enabled in changes ||
        STORAGE_KEYS.currencies in changes ||
        STORAGE_KEYS.displayMode in changes;
      if (!relevant) return;

      const snapshot = {
        ...settingsToStorage(settings),
      };
      for (const [key, change] of Object.entries(changes)) {
        snapshot[key] = change.newValue;
      }
      settings = settingsFromStorage(snapshot);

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
            converter?.setRates(rates, ratesUpdatedAt);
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
