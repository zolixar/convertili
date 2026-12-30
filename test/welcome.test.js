import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { STORAGE_KEYS } from '../src/shared/constants.js';
import { parseLauncherQuery } from '../src/welcome/launcher.js';
import { shortcutKeys } from '../src/welcome/keyboard.js';

const html = readFileSync(new URL('../src/welcome/welcome.html', import.meta.url), 'utf8');
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/welcome/welcome.js', import.meta.url))],
  bundle: true, write: false, format: 'iife', logLevel: 'silent',
});

async function openWelcome(t, { language = 'en', rates, accent } = {}) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/welcome.html' });
  t.after(() => dom.window.close());
  const clipboard = [];
  const opened = [];
  let storageListener = () => {};
  dom.window.chrome = {
    i18n: { getUILanguage: () => language },
    runtime: { getManifest: () => ({ version: '2.2.0' }) },
    commands: { getAll: async () => [{ name: 'toggle-conversion', shortcut: 'Alt+Shift+C' }] },
    storage: {
      local: {
        get: async () => (rates ? {
          [STORAGE_KEYS.rates]: rates,
          [STORAGE_KEYS.ratesUpdatedAt]: Date.now(),
          [STORAGE_KEYS.ratesProviderUpdatedAt]: Date.now() - 3 * 60 * 60 * 1000,
          [STORAGE_KEYS.ratesSource]: 'open.er-api.com',
        } : {}),
      },
      sync: { get: async () => (accent ? { [STORAGE_KEYS.accent]: accent } : {}) },
      onChanged: { addListener: (listener) => { storageListener = listener; } },
    },
  };
  Object.defineProperty(dom.window.navigator, 'clipboard', {
    value: { writeText: async (text) => { clipboard.push(text); } },
  });
  dom.window.open = (url) => { opened.push(url); };
  dom.window.Element.prototype.scrollIntoView = () => {};
  dom.window.eval(bundle.outputFiles[0].text);
  await nextTurn();
  await nextTurn();
  const { document, KeyboardEvent, Event } = dom.window;
  const input = document.getElementById('launcherInput');
  const type = (value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const press = (key, target = input, extra = {}) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra }));
  const rows = () => [...document.querySelectorAll('#launcherList [role="option"]')]
    .map((row) => row.querySelector('.launcher__value')?.textContent ?? row.textContent);
  return {
    document, input, type, press, rows, clipboard, opened, window: dom.window,
    storageChanged: (changes, area = 'local') => storageListener(changes, area),
  };
}

test('launcher queries split into an amount and a filter word', () => {
  assert.deepEqual(parseLauncherQuery('1.299,90 eur'), { amount: 1299.9, filter: 'eur' });
  assert.deepEqual(parseLauncherQuery('₺2.500 TL'), { amount: 2500, filter: '' });
  assert.deepEqual(parseLauncherQuery('dollar'), { amount: null, filter: 'dollar' });
  assert.deepEqual(shortcutKeys('Alt+Shift+C'), ['Alt', 'Shift', 'C']);
  assert.deepEqual(shortcutKeys('⌥⇧C'), ['⌥', '⇧', 'C']);
});

test('the launcher converts with cached rates, filters, and copies with Enter', async (t) => {
  const page = await openWelcome(t, { rates: { EUR: 50, USD: 40, TND: 10 } });
  assert.deepEqual(page.rows(), ['26.00 EUR', '32.50 USD', '129.99 TND']);
  assert.equal(page.document.getElementById('launcherNote').textContent, '', 'real rates, no example note');

  page.type('1.000 dolar');
  assert.deepEqual(page.rows(), [], 'Turkish "dolar" does not match the English name');
  page.type('1.000 usd');
  assert.deepEqual(page.rows(), ['25.00 USD']);

  page.type('1.000');
  page.press('ArrowDown');
  page.press('ArrowDown');
  assert.equal(page.input.getAttribute('aria-activedescendant'), 'launcher-option-2');
  page.press('Enter');
  await nextTurn();
  assert.deepEqual(page.clipboard, ['100.00 TND']);
  assert.equal(page.document.getElementById('launcherStatus').textContent, 'Copied 100.00 TND');
});

test('launcher tabs show reference rates and shops; shops open on Enter', async (t) => {
  const page = await openWelcome(t, { rates: { EUR: 50, USD: 40, TND: 10 } });
  const tabs = [...page.document.querySelectorAll('.launcher__tab')];

  tabs[1].click();
  assert.equal(tabs[1].getAttribute('aria-selected'), 'true');
  assert.deepEqual(page.rows(), ['= 50.00 TRY', '= 40.00 TRY', '= 10.00 TRY', '= 5.00 TND', '= 4.00 TND']);

  page.press('ArrowRight', tabs[1]);
  assert.equal(tabs[2].getAttribute('aria-selected'), 'true');
  assert.equal(page.document.getElementById('launcherAction').textContent, 'Open');
  page.type('');
  page.press('Enter');
  assert.deepEqual(page.opened, ['https://www.trendyol.com/']);
});

test('example rates stand in until real rates arrive, then the page updates', async (t) => {
  const page = await openWelcome(t);
  assert.equal(page.document.getElementById('launcherNote').textContent, 'Example rates until your real rates load.');
  assert.equal(page.document.getElementById('freshness').dataset.tone, 'warning');

  page.storageChanged({
    [STORAGE_KEYS.rates]: { newValue: { EUR: 50, USD: 40, TND: 10 } },
    [STORAGE_KEYS.ratesUpdatedAt]: { newValue: Date.now() },
    [STORAGE_KEYS.ratesProviderUpdatedAt]: { newValue: Date.now() - 2 * 60 * 60 * 1000 },
  });
  assert.equal(page.document.getElementById('launcherNote').textContent, '');
  assert.equal(page.rows()[0], '26.00 EUR');
  assert.equal(page.document.getElementById('freshness').textContent, 'Updated 2 hr. ago');
  const credit = page.document.getElementById('rateCredit');
  assert.equal(credit.textContent, 'Rates by Exchange Rate API');
  assert.equal(credit.getAttribute('href'), 'https://www.exchangerate-api.com');
});

test('feature demos use real chips, and the shop grid filters by category', async (t) => {
  const page = await openWelcome(t);
  const { document } = page;
  assert.equal(document.title, 'Welcome to Convertili');
  const chip = document.querySelector('#exampleChip .convertili-conversion');
  assert.ok(chip.classList.contains('convertili-ui') && chip.classList.contains('convertili-ui--auto'));
  assert.equal(chip.textContent, '(≈ 69.98 EUR · 81.37 USD · 239.66 TND)');
  assert.equal(document.querySelector('#lightChip .convertili-conversion').classList.contains('convertili-ui--dark'), false);

  const shops = () => [...document.querySelectorAll('#shopGrid [data-shop]')].map((card) => card.dataset.shop);
  assert.deepEqual(shops(), ['trendyol', 'hepsiburada', 'n11', 'akakce', 'sahibinden', 'any']);
  document.querySelector('.filter[data-category="marketplace"]').click();
  assert.deepEqual(shops(), ['trendyol', 'hepsiburada', 'n11']);
  assert.equal(document.querySelector('.filter[data-category="marketplace"]').getAttribute('aria-pressed'), 'true');

  const copy = document.querySelector('#copyDemo button');
  copy.click();
  await nextTurn();
  assert.deepEqual(page.clipboard, ['69.98 EUR | 81.37 USD | 239.66 TND']);
  assert.equal(copy.textContent, '✓ Copied');
});

test('the page and its example conversions follow the accent picked in the popup', async (t) => {
  const page = await openWelcome(t, { accent: 'blue' });
  const roots = () => [...page.document.querySelectorAll('.convertili-ui')];
  assert.ok(roots().every((root) => root.classList.contains('convertili-ui--accent-blue')));
  page.storageChanged({ [STORAGE_KEYS.accent]: { newValue: 'graphite' } }, 'sync');
  assert.equal(roots().some((root) => /--accent-/.test(root.className)), false);
});

test('keycaps follow the real shortcut and press while the keys are held', async (t) => {
  const page = await openWelcome(t);
  const caps = [...page.document.querySelectorAll('#keycaps .keycap')];
  assert.deepEqual(caps.map((cap) => cap.querySelector('.keycap__symbol').textContent), ['⌥', '⇧', 'C']);
  assert.equal(page.document.querySelectorAll('#heroKeys .kbd').length, 3);

  page.press('Shift', page.window, { shiftKey: true });
  assert.deepEqual(caps.map((cap) => cap.classList.contains('is-pressed')), [false, true, false]);
  page.window.dispatchEvent(new page.window.KeyboardEvent('keyup', { key: 'Shift' }));
  assert.ok(caps.every((cap) => !cap.classList.contains('is-pressed')));
});

test('the welcome page follows the UI language and direction', async (t) => {
  const { document } = await openWelcome(t, { language: 'ar' });
  assert.equal(document.documentElement.dir, 'rtl');
  assert.equal(document.documentElement.lang, 'ar');
  assert.equal(document.querySelector('h1').textContent, 'أسعار الليرة التركية، بعملتك.');
  assert.equal(document.getElementById('launcherInput').placeholder, 'اكتب مبلغًا، مثل 1.299,90');
});
