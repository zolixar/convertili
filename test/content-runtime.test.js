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
