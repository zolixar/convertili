import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import { startContent } from '../src/content/runtime.js';
import { LinkedConversions } from '../src/content/linked-conversions.js';
import { STORAGE_KEYS } from '../src/shared/constants.js';

test('runtime follows host layout changes, ignores its own styles, and removes deleted prices', async (t) => {
  const dom = new JSDOM(`<!doctype html><body>
    <div id="banner"></div>
    <div id="products"><a href="/product" class="product-card">
      <div class="price-info-area"><div class="current-price__current">100 TL</div></div>
    </a></div>
    <div class="order-total"><span class="price">200 TL</span></div>
  </body>`, { pretendToBeVisual: true });
  const listeners = [];
  const globals = {
    document: dom.window.document,
    Node: dom.window.Node,
    MutationObserver: dom.window.MutationObserver,
    chrome: {
      i18n: { getUILanguage: () => 'en' },
      storage: {
        sync: { get: async () => ({ convertili_sites: { trendyol: false } }) },
        local: { get: async () => ({
          [STORAGE_KEYS.rates]: { EUR: 40, USD: 50, TND: 20 },
          [STORAGE_KEYS.ratesUpdatedAt]: Date.now(),
        }) },
        onChanged: { addListener: (listener) => listeners.push(listener) },
      },
      runtime: { onMessage: { addListener: () => {} } },
    },
  };
  const originals = new Map();
  for (const [key, value] of Object.entries(globals)) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  t.after(async () => {
    listeners.forEach((listener) => listener({ [STORAGE_KEYS.enabled]: { newValue: false } }, 'sync'));
    await Promise.resolve();
    dom.window.close();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const layout = t.mock.method(LinkedConversions.prototype, 'layout');
  await startContent('trendyol');
  await delay(60);
  const document = dom.window.document;
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 2);

  const beforeHostChange = layout.mock.calls.length;
  document.getElementById('banner').style.height = '80px';
  await delay(60);
  assert.ok(layout.mock.calls.length > beforeHostChange);

  const beforeOwnChange = layout.mock.calls.length;
  document.querySelector('.convertili-conversion').style.left = '12px';
  await delay(60);
  assert.equal(layout.mock.calls.length, beforeOwnChange);

  // Removing a child matched via a descendant selector (.order-total .price)
  // detaches the child from its ancestor before the MutationObserver runs.
  document.querySelector('.order-total .price').remove();
  // Removing the last product leaves no remaining matching descendant on the
  // parent. The observer must inspect removed nodes to clean up its button.
  document.querySelector('.product-card').remove();
  await delay(360);
  assert.equal(document.querySelector('convertili-slot, .convertili-conversion, .convertili-layer'), null);
});

/**
 * Install page globals for the runtime and restore them after the test.
 *
 * @param {import('node:test').TestContext} t
 * @param {string} html
 * @param {string} [url]
 */
function installPage(t, html, url = 'https://www.trendyol.com/sr') {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { pretendToBeVisual: true, url });
  const listeners = [];
  const globals = {
    window: dom.window,
    document: dom.window.document,
    Node: dom.window.Node,
    MutationObserver: dom.window.MutationObserver,
    chrome: {
      i18n: { getUILanguage: () => 'en' },
      storage: {
        sync: { get: async () => ({}) },
        local: { get: async () => ({
          [STORAGE_KEYS.rates]: { EUR: 40, USD: 50, TND: 20 },
          [STORAGE_KEYS.ratesUpdatedAt]: Date.now(),
        }) },
        onChanged: { addListener: (listener) => listeners.push(listener) },
      },
      runtime: { onMessage: { addListener: () => {} } },
    },
  };
  const originals = new Map();
  for (const [key, value] of Object.entries(globals)) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  const storageChanged = (changes, area) => listeners.forEach((listener) => listener(changes, area));
  const setEnabled = async (newValue) => {
    listeners.forEach((listener) => listener({ [STORAGE_KEYS.enabled]: { newValue } }, 'sync'));
    await Promise.resolve();
  };
  t.after(async () => {
    await setEnabled(false);
    dom.window.close();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return { window: dom.window, document: dom.window.document, setEnabled, storageChanged };
}

test('a new copy of the script replaces the one an extension update left behind', async (t) => {
  const { document, setEnabled } = installPage(t, `
    <a href="/product" class="product-card">
      <div class="price-info-area"><div class="current-price__current">100 TL</div></div>
    </a>
    <div class="order-total"><span class="price">200 TL</span></div>
  `);
  const counts = () => ['.convertili-conversion', 'convertili-slot', '.convertili-layer']
    .map((selector) => document.querySelectorAll(selector).length);

  await startContent('trendyol');
  assert.deepEqual(counts(), [2, 1, 1]);

  // Reloading or updating the extension injects a second copy into the tab.
  await startContent('trendyol');
  assert.deepEqual(counts(), [2, 1, 1]);

  // The old copy must not come back when a price or a setting changes.
  document.querySelector('.current-price__current').textContent = '400 TL';
  await delay(360);
  assert.deepEqual(counts(), [2, 1, 1]);
  assert.match(document.querySelector('convertili-slot').textContent, /10\.00 EUR/);
  await setEnabled(false);
  assert.deepEqual(counts(), [0, 0, 0]);
  await setEnabled(true);
  assert.deepEqual(counts(), [2, 1, 1]);
});

test('the generic bundle leaves built-in shops to the built-in script', async (t) => {
  const { window } = installPage(t, '<span class="price">100 TL</span>');
  await import('../src/content/generic.js?built-in-shop');
  assert.equal(window.__convertiliGenericStarted, undefined);
});

test('constant animation around prices does not hold up new conversions', async (t) => {
  const { document } = installPage(t, '<div id="carousel"><div class="order-total"><span class="price">100 TL</span></div></div>');
  await startContent('trendyol');
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);

  // A carousel or marquee writes its style more often than the scan delay.
  const carousel = document.getElementById('carousel');
  let step = 0;
  const animation = setInterval(() => { carousel.style.left = `${step += 1}px`; }, 50);
  t.after(() => clearInterval(animation));
  carousel.insertAdjacentHTML('beforeend', '<div class="order-total"><span class="price">200 TL</span></div>');
  await delay(1700);
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 2);
});

test('a dismissed product panel stays closed when the rates refresh', async (t) => {
  const { document, storageChanged } = installPage(t, `
    <script type="application/ld+json">{"@type":"Product","name":"Mug","offers":{"price":"100","priceCurrency":"TRY"}}</script>
  `, 'https://shop.example.com/mug');
  await startContent('generic');
  assert.match(document.querySelector('.convertili-jsonld-values').textContent, /2\.50 EUR/);

  document.querySelector('.convertili-jsonld-close').click();
  storageChanged({ [STORAGE_KEYS.rates]: { newValue: { EUR: 41, USD: 51, TND: 21 } } }, 'local');
  assert.equal(document.querySelector('.convertili-jsonld-panel'), null);

  // Another product is a new question.
  document.querySelector('script').textContent = '{"@type":"Product","name":"Lamp","offers":{"price":"200","priceCurrency":"TRY"}}';
  storageChanged({ [STORAGE_KEYS.rates]: { newValue: { EUR: 40, USD: 50, TND: 20 } } }, 'local');
  assert.match(document.querySelector('.convertili-jsonld-values').textContent, /5\.00 EUR/);
});
