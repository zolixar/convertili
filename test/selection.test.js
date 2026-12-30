import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createContextMenu } from '../src/background/context-menu.js';
import { STORAGE_KEYS } from '../src/shared/constants.js';
import { createTranslator } from '../src/shared/i18n.js';
import { convertSelection } from '../src/shared/selection.js';
import { JsonLdPanel } from '../src/content/jsonld-panel.js';

const { t } = createTranslator('en');
const OPTIONS = { rates: { EUR: 50, USD: 40, TND: 10 }, currencies: ['EUR', 'TND'], feePercent: 0, locale: 'en-US', t };

test('a selected TL amount converts to the chosen currencies', () => {
  const result = convertSelection('  1.234,50 TL ', OPTIONS);
  assert.equal(result.heading, 'Selected amount');
  assert.equal(result.price, 1234.5);
  assert.equal(result.original, '1,234.50 TL');
  assert.deepEqual(result.conversions.map((item) => `${item.formatted} ${item.code}`), ['24.69 EUR', '123.45 TND']);
  assert.equal(result.note, '');
});

test('a fee is applied and named; unreadable selections explain themselves', () => {
  assert.equal(convertSelection('₺1.000', { ...OPTIONS, feePercent: 2 }).note, 'incl. 2% card fee');
  assert.equal(convertSelection('1.000 TL', { ...OPTIONS, feePercent: 2 }).conversions[0].formatted, '20.40');
  for (const text of ['hello', '100 TL and 200 TL', 'x'.repeat(100), '', '$100', '100 EUR', '£59.99']) {
    const result = convertSelection(text, OPTIONS);
    assert.equal(result.price, null, text);
    assert.equal(result.note, 'Select an amount in Turkish Lira, like 1.234,56 TL.');
  }
  assert.equal(convertSelection('100 TL', { ...OPTIONS, rates: {} }).note, 'Rates are unavailable right now.');
});

test('the context menu click injects the panel into the clicked frame only', async () => {
  const calls = [];
  const api = {
    contextMenus: { removeAll: (callback) => callback(), create: (item) => calls.push(['create', item.id, item.title]) },
    storage: {
      sync: { get: async () => ({ [STORAGE_KEYS.currencies]: ['USD'] }) },
      local: { get: async () => ({ [STORAGE_KEYS.rates]: { USD: 40 } }) },
    },
    scripting: {
      insertCSS: async ({ target, files }) => calls.push(['css', target, files]),
      executeScript: async ({ target, files, args }) => calls.push(['js', target, files ?? args]),
    },
  };
  let ensured = 0;
  const menu = createContextMenu({ api, ensureRates: async () => { ensured += 1; } });
  menu.install();
  assert.equal(calls[0][1], 'convertili-convert-selection');
  assert.match(calls[0][2], /%s/);

  calls.length = 0;
  const result = await menu.onClicked({ menuItemId: 'convertili-convert-selection', selectionText: '800 TL', frameId: 3 }, { id: 9 });
  assert.equal(ensured, 1);
  assert.equal(result.conversions[0].formatted, '20.00');
  assert.deepEqual(calls.map(([kind, target]) => [kind, target.tabId, target.frameIds]), [
    ['css', 9, [3]], ['js', 9, [3]], ['js', 9, [3]],
  ]);
  assert.deepEqual(calls[1][2], ['selection.js']);
  assert.deepEqual(calls[2][2][0], { ...result, accent: 'graphite' });

  assert.equal(await menu.onClicked({ menuItemId: 'other' }, { id: 9 }), undefined);
});

test('the panel shows a message without conversions', () => {
  const { window } = new JSDOM('<!doctype html><body></body>');
  const panel = new JsonLdPanel({ document: window.document, translator: createTranslator('en'), copyText: async () => true });
  const aside = panel.render({ product: null, conversions: [], heading: 'Selected amount', note: 'Select an amount.' });
  assert.equal(aside.getAttribute('aria-label'), 'Selected amount');
  assert.equal(aside.querySelector('.convertili-jsonld-message').textContent, 'Select an amount.');
  assert.equal(aside.querySelector('.convertili-jsonld-copy'), null);
  assert.equal(panel.render({ product: null, conversions: [] }), null);
});

test('a page Chrome protects is not reported as an extension error', async (t) => {
  // console.warn and console.error end up under "Errors" on chrome://extensions.
  const warn = t.mock.method(console, 'warn', () => {});
  const error = t.mock.method(console, 'error', () => {});
  const api = {
    contextMenus: {},
    storage: { sync: { get: async () => ({}) }, local: { get: async () => ({}) } },
    scripting: { insertCSS: async () => { throw new Error('The extensions gallery cannot be scripted.'); } },
  };
  const menu = createContextMenu({ api, ensureRates: async () => {} });
  await menu.onClicked({ menuItemId: 'convertili-convert-selection', selectionText: '800 TL' }, { id: 9 });
  assert.equal(warn.mock.callCount() + error.mock.callCount(), 0);
});
