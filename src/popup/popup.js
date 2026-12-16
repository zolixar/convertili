import { COMMAND_TOGGLE, CURRENCY_CODES, STORAGE_KEYS } from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { parseAmountInput } from '../shared/price-parser.js';
import {
  buildConversions,
  crossRate,
  formatAge,
  formatMoney,
  isStale,
  tryPerUnit,
} from '../shared/rates.js';
import {
  applySettingsChanges,
  settingsFromStorage,
  settingsToStorage,
} from '../shared/settings.js';
import { detectSite, siteName } from '../shared/sites.js';

const i18n = createTranslator(detectLocale());
const { t, locale, rtl } = i18n;

document.documentElement.lang = locale;
document.documentElement.dir = rtl ? 'rtl' : 'ltr';
document.title = t('app.title');

const elements = {
  toggle: document.getElementById('enableToggle'),
  currencyOptions: document.getElementById('currencyOptions'),
  currencyCount: document.getElementById('currencyCount'),
  displayInputs: document.querySelectorAll('input[name="displayMode"]'),
  pageActions: document.getElementById('pageActions'),
  convertPage: document.getElementById('convertPage'),
  exchanges: document.getElementById('exchangeRates'),
  lastUpdated: document.getElementById('lastUpdated'),
  refresh: document.getElementById('refreshRates'),
  amount: document.getElementById('amountInput'),
  quickResults: document.getElementById('quickResults'),
  siteStatus: document.getElementById('siteStatus'),
  version: document.getElementById('version'),
  shortcut: document.getElementById('shortcutHint'),
  status: document.getElementById('statusNotification'),
};

const state = {
  settings: settingsFromStorage({}),
  rates: {},
  ratesUpdatedAt: undefined,
  ratesSource: '',
  statusTimer: null,
  activeTabId: undefined,
  activeTabSite: null,
  convertingPage: false,
};

const currencyInputs = new Map();
const CURRENCY_SYMBOLS = { EUR: '€', USD: '$', TND: 'DT' };

void init();

async function init() {
  try {
    localizeStatic();
    buildCurrencies();
    bindStaticEvents();
    await loadState();
    renderSettings();
    renderRates();
    renderQuickConvert();
    renderVersion();
    renderShortcut();
    installStorageListener();
    await updateSiteStatus();
    void ensureRates();
  } catch (error) {
    console.error('Convertili popup failed to initialise', error);
    showStatus(t('status.initError'), 'error');
  }
}

function localizeStatic() {
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-aria-label]')) {
    element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
  }
  elements.refresh?.setAttribute('aria-label', t('rates.refreshLabel'));
  if (elements.refresh) elements.refresh.title = t('rates.refresh');
  elements.toggle?.setAttribute('aria-label', t('toggle.label'));
}

function buildCurrencies() {
  const fragment = document.createDocumentFragment();

  for (const currencyCode of CURRENCY_CODES) {
    const label = document.createElement('label');
    label.className = 'currency-option';
    label.title = t(`currency.${currencyCode}`);

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = currencyCode;
    input.name = 'convertili-currency';
    input.addEventListener('change', onCurrencyChange);

    const symbol = document.createElement('span');
    symbol.className = 'currency-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = CURRENCY_SYMBOLS[currencyCode] ?? '';

    const code = document.createElement('span');
    code.className = 'currency-code';
    code.textContent = currencyCode;

    const name = document.createElement('span');
    name.className = 'currency-name sr-only';
    name.textContent = t(`currency.${currencyCode}`);

    const check = document.createElement('span');
    check.className = 'check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';

    label.append(input, symbol, code, name, check);
    fragment.append(label);
    currencyInputs.set(currencyCode, input);
  }

  elements.currencyOptions.append(fragment);
}

function bindStaticEvents() {
  elements.toggle.addEventListener('change', onToggleChange);
  elements.refresh.addEventListener('click', () => void refreshRates(true));
  elements.amount.addEventListener('input', renderQuickConvert);
  elements.convertPage.addEventListener('click', () => void convertCurrentPage());

  for (const input of elements.displayInputs) {
    input.addEventListener('change', onDisplayModeChange);
  }
}

async function loadState() {
  const [sync, local] = await Promise.all([
    chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
    chrome.storage.local.get([
      STORAGE_KEYS.rates,
      STORAGE_KEYS.ratesUpdatedAt,
      STORAGE_KEYS.ratesSource,
    ]),
  ]);

  state.settings = settingsFromStorage(sync);
  applyRates({
    rates: local[STORAGE_KEYS.rates] ?? {},
    updatedAt: local[STORAGE_KEYS.ratesUpdatedAt],
    source: local[STORAGE_KEYS.ratesSource] ?? '',
  });
}

function renderSettings() {
  elements.toggle.checked = state.settings.enabled;
  elements.toggle.setAttribute('aria-checked', String(state.settings.enabled));

  for (const [code, input] of currencyInputs) {
    const selected = state.settings.currencies.includes(code);
    input.checked = selected;
    input.closest('.currency-option')?.classList.toggle('selected', selected);
  }

  for (const input of elements.displayInputs) {
    const selected = input.value === state.settings.displayMode;
    input.checked = selected;
    input.closest('.radio-option')?.classList.toggle('selected', selected);
  }

  elements.currencyCount.textContent = t('currencies.count', {
    count: state.settings.currencies.length,
  });
}

function renderRates() {
  const list = elements.exchanges;
  list.replaceChildren();

  // Reference rates stay visible independently of conversion preferences.
  const available = CURRENCY_CODES
    .map((code) => ({ code, rate: tryPerUnit(state.rates, code) }))
    .filter((entry) => entry.rate !== null);

  if (available.length === 0) {
    appendRateRow(list, t('rates.unavailable'));
  } else {
    for (const entry of available) {
      appendRateRow(
        list,
        `1 ${entry.code}`,
        `= ${formatMoney(entry.rate, locale)} TRY`,
      );
    }

    for (const code of ['EUR', 'USD']) {
      const rate = crossRate(state.rates, code, 'TND');
      if (rate !== null) {
        appendRateRow(list, `1 ${code}`, `= ${formatMoney(rate, locale)} TND`);
      }
    }
  }

  const updatedAt = state.ratesUpdatedAt;
  if (Number.isFinite(updatedAt)) {
    const stale = isStale(updatedAt);
    const age = formatAge(updatedAt, Date.now(), locale, 'short');
    elements.lastUpdated.textContent =
      t('rates.updated', { age }) + (stale ? ` · ${t('rates.stale')}` : '');
    elements.lastUpdated.classList.toggle('warning', stale);
    elements.lastUpdated.title = state.ratesSource
      ? t('rates.source', { source: state.ratesSource })
      : '';
  } else {
    elements.lastUpdated.textContent = t('rates.notDownloaded');
    elements.lastUpdated.classList.remove('warning');
    elements.lastUpdated.removeAttribute('title');
  }
}

function renderQuickConvert() {
  const list = elements.quickResults;
  list.replaceChildren();

  const raw = elements.amount.value.trim();
  if (!raw) return;

  const amount = parseAmountInput(raw);
  if (amount === null) {
    appendRateRow(list, t('quick.invalid'));
    return;
  }

  const conversions = buildConversions(amount, state.rates, state.settings.currencies, locale);
  if (conversions.length === 0) {
    appendRateRow(list, t('quick.unavailable'));
    return;
  }
  for (const { code, formatted } of conversions) {
    appendRateRow(list, t(`currency.${code}`), `≈ ${formatted} ${code}`);
  }
}

/**
 * @param {HTMLElement} list
 * @param {string} label
 * @param {string} [value] omitted for a message-only row
 */
function appendRateRow(list, label, value) {
  const row = document.createElement('div');
  row.className = value === undefined ? 'rate-row empty' : 'rate-row';
  const term = document.createElement('dt');
  term.textContent = label;
  row.append(term);
  if (value !== undefined) {
    const description = document.createElement('dd');
    description.textContent = value;
    row.append(description);
  }
  list.append(row);
}

function onToggleChange() {
  state.settings.enabled = elements.toggle.checked;
  elements.toggle.setAttribute('aria-checked', String(state.settings.enabled));
  void persistSettings();
  void updateSiteStatus();
  showStatus(
    state.settings.enabled ? t('status.enabled') : t('status.disabled'),
    state.settings.enabled ? 'success' : 'warning',
  );
}

function onCurrencyChange(event) {
  const selected = selectedCurrencies();

  if (selected.length === 0) {
    event.target.checked = true;
    showStatus(t('status.keepOne'), 'warning');
    return;
  }

  state.settings.currencies = selected;
  renderSettings();
  renderRates();
  renderQuickConvert();
  void persistSettings();
}

function onDisplayModeChange(event) {
  state.settings.displayMode = event.target.value;
  renderSettings();
  void persistSettings();
}

function selectedCurrencies() {
  return CURRENCY_CODES.filter((code) => currencyInputs.get(code)?.checked);
}

async function persistSettings() {
  try {
    await chrome.storage.sync.set(settingsToStorage(state.settings));
  } catch (error) {
    console.error('Convertili: could not save settings', error);
    showStatus(t('status.saveError'), 'error');
  }
}

function applyRates({ rates, updatedAt, source }) {
  state.rates = rates && typeof rates === 'object' ? rates : {};
  state.ratesUpdatedAt = updatedAt;
  state.ratesSource = source ?? '';
  renderRates();
  renderQuickConvert();
}

async function ensureRates() {
  if (Object.keys(state.rates).length > 0 && !isStale(state.ratesUpdatedAt)) return;
  await refreshRates(false, { silent: true });
}

async function refreshRates(force, options = {}) {
  const silent = options.silent === true;

  elements.refresh.disabled = true;
  elements.refresh.classList.add('is-loading');
  elements.refresh.setAttribute('aria-busy', 'true');
  elements.refresh.title = t('rates.refreshing');

  try {
    const response = await chrome.runtime.sendMessage({
      type: force ? 'rates:refresh' : 'rates:ensure',
    });

    if (response?.ok) {
      applyRates({
        rates: response.rates ?? state.rates,
        updatedAt: response.updatedAt ?? state.ratesUpdatedAt,
        source: response.source ?? state.ratesSource,
      });
      if (!silent) showStatus(t('status.ratesUpdated'), 'success');
      return;
    }

    if (!silent) {
      showStatus(
        response?.error ? t('rates.refreshFailed') : t('rates.refreshError'),
        'error',
      );
    } else if (Object.keys(state.rates).length === 0) {
      showStatus(t('rates.noConnection'), 'warning');
    }
  } catch (error) {
    console.error('Convertili: rate refresh request failed', error);
    if (!silent) showStatus(t('rates.refreshError'), 'error');
  } finally {
    elements.refresh.disabled = false;
    elements.refresh.classList.remove('is-loading');
    elements.refresh.removeAttribute('aria-busy');
    elements.refresh.title = t('rates.refresh');
  }
}

function installStorageListener() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      const rates = changes[STORAGE_KEYS.rates];
      const updatedAt = changes[STORAGE_KEYS.ratesUpdatedAt];
      const source = changes[STORAGE_KEYS.ratesSource];
      if (!rates && !updatedAt && !source) return;
      applyRates({
        rates: rates ? rates.newValue : state.rates,
        updatedAt: updatedAt ? updatedAt.newValue : state.ratesUpdatedAt,
        source: source ? source.newValue : state.ratesSource,
      });
      return;
    }

    if (areaName !== 'sync') return;
    const next = applySettingsChanges(state.settings, changes);
    if (!next) return;
    state.settings = next;
    renderSettings();
    renderRates();
    renderQuickConvert();
    void updateSiteStatus();
  });
}

async function updateSiteStatus() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs?.[0];
    state.activeTabId = tab?.id;
    if (typeof state.activeTabId !== 'number') {
      setConvertPageVisible(false);
      setSiteStatus(t('sites.notActive'), '');
      return false;
    }

    const response = await chrome.tabs
      .sendMessage(state.activeTabId, { type: 'site:status' })
      .catch(() => null);

    if (response?.site) {
      setConvertPageVisible(false);
      const name =
        response.site === 'generic'
          ? t('sites.generic')
          : siteName(response.site);
      if (!state.settings.enabled) {
        setSiteStatus(t('sites.paused', { site: name }), 'disabled');
      } else {
        setSiteStatus(t('sites.active', { site: name }), 'active');
      }
      return true;
    }

    try {
      state.activeTabSite = detectSite(new URL(tab.url).hostname);
    } catch {
      state.activeTabSite = null;
    }

    setSiteStatus(t('sites.notActive'), '');
    setConvertPageVisible(
      Boolean(
        state.settings.enabled &&
          typeof tab.url === 'string' &&
          /^https?:/i.test(tab.url),
      ),
    );
    return false;
  } catch {
    state.activeTabSite = null;
    setConvertPageVisible(false);
    setSiteStatus(t('sites.notActive'), '');
    return false;
  }
}

async function convertCurrentPage() {
  if (state.convertingPage || typeof state.activeTabId !== 'number') return;

  state.convertingPage = true;
  elements.convertPage.disabled = true;
  elements.convertPage.textContent = t('sites.converting');

  try {
    await chrome.scripting.insertCSS({
      target: { tabId: state.activeTabId },
      files: ['styles.css'],
    });
    await chrome.scripting.executeScript({
      target: { tabId: state.activeTabId },
      files: [state.activeTabSite ? 'content.js' : 'generic.js'],
    });

    await new Promise((resolve) => setTimeout(resolve, 300));
    let active = await updateSiteStatus();
    if (!active) {
      // The injected bundle may still be reading settings/rates.
      await new Promise((resolve) => setTimeout(resolve, 500));
      active = await updateSiteStatus();
    }

    if (active) {
      showStatus(t('status.pageConverted'), 'success');
    } else {
      showStatus(t('sites.convertError'), 'error');
    }
  } catch (error) {
    console.error('Convertili: could not convert this page', error);
    showStatus(t('sites.convertError'), 'error');
  } finally {
    state.convertingPage = false;
    elements.convertPage.disabled = false;
    elements.convertPage.textContent = t('sites.convertPage');
  }
}

function setConvertPageVisible(visible) {
  elements.convertPage.hidden = !visible;
  elements.pageActions.hidden = !visible;
  if (visible) elements.convertPage.textContent = t('sites.convertPage');
}

function setSiteStatus(text, stateName) {
  elements.siteStatus.textContent = text;
  if (stateName) {
    elements.siteStatus.dataset.state = stateName;
  } else {
    delete elements.siteStatus.dataset.state;
  }
}

function renderVersion() {
  try {
    elements.version.textContent = `v${chrome.runtime.getManifest().version}`;
  } catch {
    elements.version.textContent = '';
  }
}

async function renderShortcut() {
  try {
    const commands = await chrome.commands.getAll();
    const command = commands.find((entry) => entry.name === COMMAND_TOGGLE);
    elements.shortcut.textContent = command?.shortcut ?? t('shortcut.notSet');
    elements.shortcut.title = t('shortcut.change');
  } catch {
    elements.shortcut.textContent = t('shortcut.notSet');
  }
}

function showStatus(message, type = 'success', duration = 2200) {
  if (state.statusTimer) clearTimeout(state.statusTimer);

  elements.status.textContent = message;
  elements.status.className = `status-notification ${type}`;
  // Force a style flush so repeated identical toasts animate again.
  void elements.status.offsetWidth;
  elements.status.classList.add('show');

  state.statusTimer = setTimeout(() => {
    elements.status.classList.remove('show');
    state.statusTimer = null;
  }, duration);
}
