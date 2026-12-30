import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { JsonLdPanel } from '../src/content/jsonld-panel.js';
import { createTranslator } from '../src/shared/i18n.js';

function setup(options = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const panel = new JsonLdPanel({
    document: dom.window.document,
    translator: createTranslator('en'),
    copyText: async () => true,
    ...options,
  });
  return { dom, document: dom.window.document, panel };
}

const PRODUCT = { price: 100, name: 'Test Product' };
const CONVERSIONS = [
  { code: 'EUR', formatted: '2.50' },
  { code: 'USD', formatted: '2.00' },
];

test('renders the product price, conversions and localized controls', () => {
  const { document, panel } = setup();
  panel.render({ product: PRODUCT, conversions: CONVERSIONS });

  const aside = document.querySelector('.convertili-jsonld-panel');
  assert.ok(aside);
  assert.equal(aside.getAttribute('aria-label'), 'Product price');
  assert.match(aside.textContent, /Test Product/);
  assert.match(aside.textContent, /100\.00 TL/);
  assert.match(aside.textContent, /2\.50 EUR/);
  assert.match(aside.textContent, /2\.00 USD/);
  assert.equal(aside.dir, 'ltr');
  assert.equal(aside.lang, 'en');
});

test('the close control removes the panel and notifies the caller', () => {
  const { document, panel } = setup();
  let dismissed = false;
  panel.render({
    product: PRODUCT,
    conversions: CONVERSIONS,
    onDismiss: () => {
      dismissed = true;
    },
  });

  document.querySelector('.convertili-jsonld-close').click();
  assert.equal(document.querySelector('.convertili-jsonld-panel'), null);
  assert.equal(dismissed, true);
  assert.equal(panel.element, null);
});

test('copying updates the button and live region', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, panel } = setup();
  panel.render({ product: PRODUCT, conversions: CONVERSIONS });

  const copy = document.querySelector('.convertili-jsonld-copy');
  copy.click();

  await Promise.resolve();
  await Promise.resolve();

  assert.equal(copy.textContent, '✓ Copied');
  assert.match(
    document.querySelector('[aria-live="polite"]').textContent,
    /^Copied /,
  );

  t.mock.timers.tick(1300);
  assert.equal(copy.textContent, 'Copy');
});

test('Arabic rendering is right-to-left', () => {
  const { document, panel } = setup({
    translator: createTranslator('ar'),
  });
  panel.render({ product: PRODUCT, conversions: CONVERSIONS });

  const aside = document.querySelector('.convertili-jsonld-panel');
  assert.equal(aside.dir, 'rtl');
  assert.equal(aside.lang, 'ar');
  assert.match(aside.textContent, /سعر المنتج/);
});

test('the panel follows a dark page', () => {
  const { document, panel } = setup();
  panel.render({ product: PRODUCT, conversions: CONVERSIONS });
  assert.equal(document.querySelector('.convertili-jsonld-panel.convertili-ui--dark'), null);

  document.body.style.background = '#0f1012';
  panel.render({ product: PRODUCT, conversions: CONVERSIONS });
  assert.ok(document.querySelector('.convertili-jsonld-panel.convertili-ui--dark'));
});

test('the panel uses the chosen accent', () => {
  const { document, panel } = setup();
  panel.render({ product: PRODUCT, conversions: CONVERSIONS, accent: 'green' });
  assert.ok(document.querySelector('.convertili-jsonld-panel').classList.contains('convertili-ui--accent-green'));
});
