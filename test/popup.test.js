import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { SETTINGS_VERSION, STORAGE_KEYS } from '../src/shared/constants.js';

const html = readFileSync(new URL('../src/popup/popup.html', import.meta.url), 'utf8');
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/popup/popup.js', import.meta.url))],
  bundle: true,
  write: false,
  format: 'iife',
  logLevel: 'silent',
});

async function openPopup(t, {
  sync = {},
  rates = { EUR: 56, USD: 50, TND: 16 },
  generic = false,
  refreshResponse = { ok: false },
} = {}) {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const saved = [];
  let storageListener;
  dom.window.chrome = {
    i18n: { getUILanguage: () => 'en' },
    storage: {
      sync: {
        get: async () => sync,
        set: async (values) => { saved.push(values); },
      },
      local: { get: async () => ({
        [STORAGE_KEYS.rates]: rates,
        [STORAGE_KEYS.ratesUpdatedAt]: Date.now(),
      }) },
      onChanged: { addListener: (listener) => { storageListener = listener; } },
    },
    runtime: {
      getManifest: () => ({ version: '2.1.0' }),
      sendMessage: async () => refreshResponse,
    },
    tabs: {
      query: async () => [{ id: 1, url: generic ? 'https://example.com/shop' : 'https://www.trendyol.com' }],
      sendMessage: async () => generic ? undefined : { site: 'trendyol', active: true },
    },
    commands: { getAll: async () => [] },
  };
  dom.window.eval(bundle.outputFiles[0].text);
  await nextTurn();
  const { document, Event } = dom.window;
  assert.notEqual(document.getElementById('statusNotification').textContent, 'Convertili could not load its settings');
  return { document, Event, saved, storageChanged: (changes) => storageListener(changes, 'local') };
}

function rateRows(document) {
  return [...document.querySelectorAll('#exchangeRates .rate-row')]
    .map((row) => `${row.querySelector('dt').textContent} ${row.querySelector('dd')?.textContent ?? ''}`.trim());
}

test('popup orders sections, offers exactly three currencies, and has no site switches', async (t) => {
  const { document } = await openPopup(t);
  assert.deepEqual([...document.querySelectorAll('main > section')].map((section) => section.getAttribute('aria-labelledby')), [
    'convert-heading', 'rates-heading', 'currencies-heading', 'display-heading',
  ]);
  assert.deepEqual([...document.querySelectorAll('[name="convertili-currency"]')].map((input) => input.value), ['EUR', 'USD', 'TND']);
  assert.equal(document.querySelector('#siteOptions, #sites-heading, [name="convertili-site"]'), null);
  assert.deepEqual(rateRows(document), [
    '1 EUR = 56.00 TRY', '1 USD = 50.00 TRY', '1 TND = 16.00 TRY',
    '1 EUR = 3.50 TND', '1 USD = 3.13 TND',
  ]);
});

test('EUR reference rates remain visible when only TND conversions are selected', async (t) => {
  const { document, Event, saved, storageChanged } = await openPopup(t, {
    sync: { [STORAGE_KEYS.currencies]: ['TND'] },
  });
  const input = document.getElementById('amountInput');
  input.value = '1.120,00';
  input.dispatchEvent(new Event('input'));
  assert.equal(document.querySelectorAll('#quickResults .rate-row').length, 1);
  assert.equal(document.querySelector('#quickResults dd').textContent, '≈ 70.00 TND');
  assert.ok(rateRows(document).includes('1 EUR = 56.00 TRY'));
  assert.ok(rateRows(document).includes('1 EUR = 3.50 TND'));

  const euro = document.querySelector('input[value="EUR"]');
  euro.checked = true;
  euro.dispatchEvent(new Event('change'));
  await nextTurn();
  assert.deepEqual(Array.from(saved.at(-1)[STORAGE_KEYS.currencies]), ['EUR', 'TND']);
  assert.equal('convertili_sites' in saved.at(-1), false);
  assert.equal(document.querySelectorAll('#quickResults .rate-row').length, 2);

  storageChanged({ [STORAGE_KEYS.rates]: { newValue: { EUR: 60, USD: 48, TND: 15 } } });
  assert.ok(rateRows(document).includes('1 EUR = 60.00 TRY'));
  assert.ok(rateRows(document).includes('1 EUR = 4.00 TND'));
});

test('legacy settings cannot hide currencies or disable a built-in site', async (t) => {
  const { document } = await openPopup(t, {
    sync: {
      [STORAGE_KEYS.currencies]: ['XXX'],
      convertili_sites: { trendyol: false },
    },
  });
  assert.equal(document.querySelectorAll('[name="convertili-currency"]:checked').length, 3);
  assert.equal(document.getElementById('siteStatus').textContent, 'Active on Trendyol');
});

test('on-demand page conversion is offered above the settings', async (t) => {
  const { document } = await openPopup(t, { generic: true });
  const actions = document.getElementById('pageActions');
  assert.equal(document.getElementById('convertPage').hidden, false);
  assert.equal(actions.hidden, false);
  assert.equal(actions.previousElementSibling.tagName, 'HEADER');
  assert.equal(actions.nextElementSibling.tagName, 'MAIN');
});

test('missing rates show an unavailable message instead of invalid numbers', async (t) => {
  const { document, Event } = await openPopup(t, { rates: {} });
  assert.match(document.getElementById('exchangeRates').textContent, /Rates are unavailable/);
  document.getElementById('amountInput').value = '100';
  document.getElementById('amountInput').dispatchEvent(new Event('input'));
  assert.match(document.getElementById('quickResults').textContent, /Rates are unavailable/);
  assert.doesNotMatch(document.querySelector('main').textContent, /NaN|Infinity/);
});

test('a failed refresh only mentions last good rates when it returned some', async (t) => {
  const cases = [
    [{ ok: false, error: 'offline' }, 'Could not refresh rates'],
    [{ ok: false, error: 'offline', rates: { EUR: 56 } }, 'Refresh failed; showing last good rates'],
  ];
  for (const [refreshResponse, message] of cases) {
    const { document } = await openPopup(t, { refreshResponse });
    document.getElementById('refreshRates').click();
    await nextTurn();
    const toast = document.getElementById('statusNotification');
    assert.equal(toast.textContent, message);
    assert.equal(toast.dataset.tone, 'danger');
  }
});

test('background upgrade cleans unsupported saved currencies and retired site switches', async (t) => {
  const background = await build({
    entryPoints: [fileURLToPath(new URL('../src/background/index.js', import.meta.url))],
    bundle: true, write: false, format: 'iife', logLevel: 'silent',
  });
  const dom = new JSDOM('', { runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const stored = {
    [STORAGE_KEYS.enabled]: false,
    [STORAGE_KEYS.currencies]: ['XXX', 'EUR'],
    [STORAGE_KEYS.displayMode]: 'full',
    [STORAGE_KEYS.settingsVersion]: 3,
    convertili_sites: { trendyol: false },
  };
  let installed;
  dom.window.fetch = async () => { throw new Error('Fresh cache should avoid a fetch'); };
  dom.window.chrome = {
    runtime: {
      onInstalled: { addListener: (listener) => { installed = listener; } },
      onStartup: { addListener: () => {} },
      onMessage: { addListener: () => {} },
    },
    alarms: {
      get: (_name, callback) => callback({ periodInMinutes: 15 }),
      onAlarm: { addListener: () => {} },
    },
    commands: { onCommand: { addListener: () => {} } },
    storage: {
      sync: {
        get: async () => stored,
        set: async (values) => { Object.assign(stored, values); },
        remove: async (keys) => { for (const key of [keys].flat()) delete stored[key]; },
      },
      local: { get: async () => ({
        [STORAGE_KEYS.rates]: { EUR: 56, USD: 50, TND: 16 },
        [STORAGE_KEYS.ratesUpdatedAt]: Date.now(),
      }) },
    },
  };
  dom.window.eval(background.outputFiles[0].text);
  installed({ reason: 'update' });
  await nextTurn();
  assert.equal(stored[STORAGE_KEYS.enabled], false);
  assert.deepEqual(Array.from(stored[STORAGE_KEYS.currencies]), ['EUR']);
  assert.equal(stored[STORAGE_KEYS.displayMode], 'full');
  assert.equal(stored[STORAGE_KEYS.settingsVersion], SETTINGS_VERSION);
  assert.equal('convertili_sites' in stored, false);
});
