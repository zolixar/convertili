import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import {
  FALLBACK_RATE_SOURCE,
  RATE_SOURCE,
  SETTINGS_VERSION,
  STORAGE_KEYS,
} from '../src/shared/constants.js';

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
  fetchedAt = Date.now(),
  publishedAt,
  source,
  grant = true,
  conversions = 12,
  granted = new Set(),
} = {}) {
  const requests = [];
  const opened = [];
  const clipboard = [];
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
        [STORAGE_KEYS.ratesUpdatedAt]: fetchedAt,
        [STORAGE_KEYS.ratesProviderUpdatedAt]: publishedAt,
        [STORAGE_KEYS.ratesSource]: source,
      }) },
      onChanged: { addListener: (listener) => { storageListener = listener; } },
    },
    runtime: {
      getManifest: () => ({ version: '2.1.0' }),
      sendMessage: async () => refreshResponse,
    },
    tabs: {
      create: async (options) => { opened.push(options.url); },
      query: async () => [{ id: 1, url: generic ? 'https://example.com/shop?session=secret' : 'https://www.trendyol.com' }],
      sendMessage: async () => generic ? undefined : { site: 'trendyol', active: true, candidates: 12, conversions },
    },
    commands: { getAll: async () => [] },
    permissions: {
      getAll: async () => ({ origins: [...granted] }),
      onAdded: { addListener: () => {} },
      onRemoved: { addListener: () => {} },
      contains: async ({ origins }) => granted.has(origins[0]),
      request: async ({ origins }) => { requests.push(origins[0]); if (grant) granted.add(origins[0]); return grant; },
      remove: async ({ origins }) => granted.delete(origins[0]),
    },
  };
  Object.defineProperty(dom.window.navigator, 'clipboard', {
    value: { writeText: async (text) => { clipboard.push(text); } },
  });
  dom.window.eval(bundle.outputFiles[0].text);
  await nextTurn();
  const { document, Event } = dom.window;
  assert.notEqual(document.getElementById('statusNotification').textContent, 'Convertili could not load its settings');
  return {
    document, Event, saved, requests, granted, opened, clipboard, window: dom.window,
    storageChanged: (changes, area = 'local') => storageListener(changes, area),
  };
}

function rateRows(document) {
  return [...document.querySelectorAll('#exchangeRates .rate-row')]
    .map((row) => `${row.querySelector('dt').textContent} ${row.querySelector('dd')?.textContent ?? ''}`.trim());
}

test('popup orders sections, lists selected currencies first, and has no site switches', async (t) => {
  const { document } = await openPopup(t);
  assert.deepEqual([...document.querySelectorAll('main > section')].map((section) => section.getAttribute('aria-labelledby')), [
    'convert-heading', 'rates-heading', 'currencies-heading', 'fee-heading', 'display-heading', 'accent-heading',
    'remembered-heading',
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
  // Kept in the order picked: compact cards lead with the first currency.
  assert.deepEqual(Array.from(saved.at(-1)[STORAGE_KEYS.currencies]), ['TND', 'EUR']);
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

test('other shops offer "Always convert", which asks for that site only', async (t) => {
  const { document, Event, requests, granted } = await openPopup(t, { generic: true });
  const row = document.getElementById('alwaysRow');
  const toggle = document.getElementById('alwaysToggle');
  assert.equal(row.hidden, false);
  assert.equal(document.getElementById('alwaysLabel').textContent, 'Always convert on example.com');
  assert.equal(toggle.checked, false);

  toggle.checked = true;
  toggle.dispatchEvent(new Event('change'));
  await nextTurn();
  assert.deepEqual(requests, ['https://example.com/*']);
  assert.ok(granted.has('https://example.com/*'));
  assert.equal(document.getElementById('statusNotification').textContent, 'example.com will be converted automatically');

  toggle.checked = false;
  toggle.dispatchEvent(new Event('change'));
  await nextTurn();
  assert.equal(granted.size, 0);
});

test('a declined permission unticks "Always convert"', async (t) => {
  const { document, Event } = await openPopup(t, { generic: true, grant: false });
  const toggle = document.getElementById('alwaysToggle');
  toggle.checked = true;
  toggle.dispatchEvent(new Event('change'));
  await nextTurn();
  assert.equal(toggle.checked, false);
  assert.equal(document.getElementById('statusNotification').textContent, 'Access to this site was not granted');
});

test('"Report a problem" copies counts without the query string and opens the issue form', async (t) => {
  const { document, clipboard, opened, window } = await openPopup(t, { generic: true });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  document.getElementById('reportProblem').click();
  await nextTurn();
  assert.equal(clipboard.length, 1);
  assert.match(clipboard[0], /^Page: https:\/\/example\.com\/shop$/m);
  assert.doesNotMatch(clipboard[0], /secret/);
  assert.match(clipboard[0], /^Site: not running$/m);
  assert.equal(document.getElementById('statusNotification').textContent, 'Report copied. Paste it into the GitHub issue.');
  t.mock.timers.tick(1200);
  assert.deepEqual(opened, ['https://github.com/zolixar/convertili/issues/new?template=broken-page.md']);
  assert.ok(window);
});

test('remembered sites are listed and can be removed', async (t) => {
  const granted = new Set(['https://shop.example.com/*', 'https://store.test/*']);
  const { document } = await openPopup(t, { granted });
  const section = document.getElementById('sitesSection');
  assert.equal(section.hidden, false);
  assert.equal(document.getElementById('sitesCount').textContent, '2 sites');
  const items = [...document.querySelectorAll('#sitesList li')];
  assert.deepEqual(items.map((item) => item.querySelector('span').textContent), ['shop.example.com', 'store.test']);

  const remove = items[0].querySelector('button');
  assert.equal(remove.getAttribute('aria-label'), 'Stop converting shop.example.com');
  remove.click();
  await nextTurn();
  await nextTurn();
  assert.deepEqual([...granted], ['https://store.test/*']);
  assert.equal(document.querySelectorAll('#sitesList li').length, 1);
  assert.equal(document.getElementById('statusNotification').textContent, 'shop.example.com will no longer be converted automatically');
});

test('the remembered list stays hidden when no site is remembered', async (t) => {
  const { document } = await openPopup(t);
  assert.equal(document.getElementById('sitesSection').hidden, true);
});

test('built-in sites never offer "Always convert"', async (t) => {
  const { document } = await openPopup(t);
  assert.equal(document.getElementById('alwaysRow').hidden, true);
  assert.equal(document.getElementById('pageActions').hidden, true);
});

test('the currency picker offers every currency with a rate, searchable, up to six', async (t) => {
  const rates = { EUR: 56, USD: 50, TND: 16, GBP: 64, JPY: 0.3, CHF: 60, SEK: 5, NOK: 5 };
  const { document, Event, saved } = await openPopup(t, { rates });
  const chips = () => [...document.querySelectorAll('#currencyChips .chip')].map((chip) => chip.dataset.code);
  const option = (code) => document.querySelector(`#currencyOptions input[value="${code}"]`);
  assert.deepEqual(chips(), ['EUR', 'USD', 'TND']);
  assert.equal(document.querySelectorAll('#currencyOptions input').length, 8);
  assert.equal(document.querySelector('#currencyOptions .picker__option').textContent.includes('Euro'), true);

  const toggle = document.getElementById('addCurrency');
  toggle.click();
  assert.equal(document.getElementById('currencyPicker').hidden, false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');

  const search = document.getElementById('currencySearch');
  search.value = 'pound';
  search.dispatchEvent(new Event('input'));
  const visible = [...document.querySelectorAll('#currencyOptions .picker__option')].filter((item) => !item.hidden);
  assert.deepEqual(visible.map((item) => item.querySelector('input').value), ['GBP']);

  for (const code of ['GBP', 'JPY', 'CHF']) {
    option(code).checked = true;
    option(code).dispatchEvent(new Event('change'));
  }
  assert.deepEqual(chips(), ['EUR', 'USD', 'TND', 'GBP', 'JPY', 'CHF']);
  assert.deepEqual(Array.from(saved.at(-1)[STORAGE_KEYS.currencies]), ['EUR', 'USD', 'TND', 'GBP', 'JPY', 'CHF']);

  option('SEK').checked = true;
  option('SEK').dispatchEvent(new Event('change'));
  assert.equal(option('SEK').checked, false, 'a seventh currency is refused');
  assert.equal(document.getElementById('statusNotification').textContent, 'Pick up to 6 currencies');

  document.querySelector('#currencyChips [data-code="USD"] .chip__remove').click();
  assert.deepEqual(chips(), ['EUR', 'TND', 'GBP', 'JPY', 'CHF']);
  assert.equal(option('USD').checked, false);
});

test('the last currency cannot be removed', async (t) => {
  const { document } = await openPopup(t, { sync: { [STORAGE_KEYS.currencies]: ['TND'] } });
  document.querySelector('#currencyChips [data-code="TND"] .chip__remove').click();
  assert.equal(document.querySelectorAll('#currencyChips .chip').length, 1);
  assert.equal(document.getElementById('statusNotification').textContent, 'Keep at least one currency selected');
});

test('a card fee is saved, applied to quick conversions and called out', async (t) => {
  const { document, Event, saved } = await openPopup(t);
  const fee = document.getElementById('feeInput');
  fee.value = '2,54';
  fee.dispatchEvent(new Event('change'));
  assert.equal(fee.value, '2.5');
  assert.equal(saved.at(-1)[STORAGE_KEYS.feePercent], 2.5);

  const amount = document.getElementById('amountInput');
  amount.value = '1.120';
  amount.dispatchEvent(new Event('input'));
  // 1,120 / 56 = 20 EUR, plus 2.5% = 20.50 EUR.
  assert.equal(document.querySelector('#quickResults dd').textContent, '≈ 20.50 EUR');
  assert.match(document.getElementById('quickResults').textContent, /Includes a 2\.5% card fee/);
  // Reference rates stay raw.
  assert.ok(rateRows(document).includes('1 EUR = 56.00 TRY'));

  fee.value = '50';
  fee.dispatchEvent(new Event('change'));
  assert.equal(fee.value, '10', 'capped at 10%');
});

test('picking an accent colours the popup, names it and is saved', async (t) => {
  const { document, Event, saved, storageChanged } = await openPopup(t);
  const root = document.documentElement;
  const name = document.getElementById('accentName');
  assert.equal(name.textContent, 'Graphite');
  assert.doesNotMatch(root.className, /--accent-/);

  const purple = document.querySelector('input[name="accent"][value="purple"]');
  assert.equal(purple.getAttribute('aria-label'), 'Purple');
  purple.checked = true;
  purple.dispatchEvent(new Event('change'));
  assert.equal(saved.at(-1)[STORAGE_KEYS.accent], 'purple');
  assert.equal(name.textContent, 'Purple');
  assert.ok(root.classList.contains('convertili-ui--accent-purple'));

  storageChanged({ [STORAGE_KEYS.accent]: { newValue: 'orange' } }, 'sync');
  assert.equal(document.querySelector('input[name="accent"]:checked').value, 'orange');
  assert.ok(root.classList.contains('convertili-ui--accent-orange'));
  assert.equal(root.classList.contains('convertili-ui--accent-purple'), false);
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

test('freshness shows when the provider published rates and when they were checked', async (t) => {
  const hour = 60 * 60 * 1000;
  const { document } = await openPopup(t, {
    fetchedAt: Date.now() - 5 * 60 * 1000,
    publishedAt: Date.now() - 6 * hour,
  });
  const label = document.getElementById('lastUpdated');
  assert.equal(label.textContent, 'Updated 6 hr. ago');
  assert.equal(label.title, 'Checked 5 min. ago');
  assert.equal(label.dataset.tone, undefined);

  const stale = await openPopup(t, { publishedAt: Date.now() - 72 * hour });
  assert.match(stale.document.getElementById('lastUpdated').textContent, /· stale$/);
  assert.equal(stale.document.getElementById('lastUpdated').dataset.tone, 'warning');
});

test('the popup credits the provider whose rates are shown', async (t) => {
  // The primary provider's free plan requires a visible link.
  const credit = async (source) => {
    const { document } = await openPopup(t, { source });
    const link = document.getElementById('rateCredit');
    return [link.textContent, link.getAttribute('href'), link.hidden];
  };
  const primary = ['Rates by Exchange Rate API', 'https://www.exchangerate-api.com', false];
  assert.deepEqual(await credit(RATE_SOURCE), primary);
  assert.deepEqual(await credit(undefined), primary);
  assert.deepEqual(await credit(FALLBACK_RATE_SOURCE),
    ['Rates by currency-api', 'https://github.com/fawazahmed0/exchange-api', false]);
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
  const openedTabs = [];
  const menus = [];
  dom.window.fetch = async () => { throw new Error('Fresh cache should avoid a fetch'); };
  dom.window.chrome = {
    runtime: {
      getManifest: () => ({ host_permissions: [], content_scripts: [] }),
      getURL: (file) => `chrome-extension://test/${file}`,
      onInstalled: { addListener: (listener) => { installed = listener; } },
      onStartup: { addListener: () => {} },
      onMessage: { addListener: () => {} },
    },
    permissions: {
      getAll: async () => ({ origins: [] }),
      onAdded: { addListener: () => {} },
      onRemoved: { addListener: () => {} },
    },
    scripting: { getRegisteredContentScripts: async () => [] },
    alarms: {
      get: (_name, callback) => callback({ periodInMinutes: 15 }),
      onAlarm: { addListener: () => {} },
    },
    commands: { onCommand: { addListener: () => {} } },
    tabs: { create: async (options) => { openedTabs.push(options.url); } },
    contextMenus: {
      onClicked: { addListener: () => {} },
      removeAll: (callback) => { menus.length = 0; callback(); },
      create: (item) => { menus.push(item); },
    },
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
  assert.deepEqual(openedTabs, [], 'updates do not reopen the welcome page');
  assert.deepEqual(menus.map((item) => [item.id, item.contexts[0]]), [['convertili-convert-selection', 'selection']]);

  installed({ reason: 'install' });
  await nextTurn();
  assert.deepEqual(openedTabs, ['chrome-extension://test/welcome.html']);
});

/** What chrome.storage.onChanged reports after the popup saved settings. */
const savedChanges = (values) => Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { newValue }]));

test('saving a currency keeps the open list, its focus and scroll position', async (t) => {
  const { document, Event, saved, storageChanged } = await openPopup(t);
  document.getElementById('addCurrency').click();
  const option = document.querySelector('[name="convertili-currency"][value="TND"]');
  option.focus();
  option.checked = false;
  option.dispatchEvent(new Event('change'));
  await nextTurn();
  storageChanged(savedChanges(saved.at(-1)), 'sync');
  assert.equal(option.isConnected, true, 'the list was not rebuilt');
  assert.equal(document.activeElement, option);
});

test('removing a currency chip moves focus to the next one', async (t) => {
  const { document } = await openPopup(t);
  const chips = () => [...document.querySelectorAll('.chip__remove')];
  chips()[0].focus();
  chips()[0].click();
  assert.equal(document.activeElement, chips()[0]);
  assert.equal(chips().length, 2);
});

test('the card fee is saved while typing, so closing the popup keeps it', async (t) => {
  const { document, Event, saved, storageChanged } = await openPopup(t);
  const fee = document.getElementById('feeInput');
  fee.focus();
  fee.value = '2,';
  fee.dispatchEvent(new Event('input'));
  await nextTurn();
  assert.equal(saved.at(-1)[STORAGE_KEYS.feePercent], 2);
  storageChanged(savedChanges(saved.at(-1)), 'sync');
  assert.equal(fee.value, '2,', 'the field is left alone while typing');
  fee.value = '2,5';
  fee.dispatchEvent(new Event('input'));
  await nextTurn();
  assert.equal(saved.at(-1)[STORAGE_KEYS.feePercent], 2.5);
});

test('a page without lira prices says so instead of claiming to be active', async (t) => {
  const status = async (options) => {
    const { document } = await openPopup(t, options);
    const element = document.getElementById('siteStatus');
    return [element.textContent, element.dataset.tone];
  };
  assert.deepEqual(await status({}), ['Active on Trendyol', 'success']);
  assert.deepEqual(await status({ conversions: 0 }), ['No lira prices found here', 'warning']);
  // Without rates nothing converts, which is a different problem.
  assert.deepEqual(await status({ conversions: 0, rates: {} }), ['Active on Trendyol', 'success']);
});
