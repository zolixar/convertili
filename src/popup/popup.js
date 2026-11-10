import {
  COMMAND_TOGGLE,
  CURRENCIES,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { parseAmountInput } from '../shared/price-parser.js';
import {
  convertAmount,
  crossRate,
  formatAge,
  formatMoney,
  formatRate,
  isStale,
  tryPerUnit,
} from '../shared/rates.js';
import {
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
  elements.toggle?.setAttribute('aria-label', t('toggle.label'));
}

function buildCurrencies() {
  const fragment = document.createDocumentFragment();

  for (const currency of CURRENCIES) {
    const label = document.createElement('label');
    label.className = 'currency-option';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = currency.code;
    input.name = 'convertili-currency';
    input.addEventListener('change', onCurrencyChange);

    const code = document.createElement('span');
    code.className = 'currency-code';
    code.textContent = currency.code;

    const name = document.createElement('span');
    name.className = 'currency-name';
    name.textContent = t(`currency.${currency.code}`);

    const check = document.createElement('span');
    check.className = 'check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';

    label.append(input, code, name, check);
    fragment.append(label);
    currencyInputs.set(currency.code, input);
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
  const available = CURRENCIES
    .map(({ code }) => ({ code, rate: tryPerUnit(state.rates, code) }))
    .filter((entry) => entry.rate !== null);

  if (available.length === 0) {
    appendEmptyRow(list, t('rates.unavailable'));
  } else {
    for (const entry of available) {
      appendRateRow(
        list,
        `1 ${entry.code}`,
        `= ${formatRate(entry.rate, locale)} TRY`,
      );
    }

    for (const code of ['EUR', 'USD']) {
      const rate = crossRate(state.rates, code, 'TND');
      if (rate !== null) {
        appendRateRow(list, `1 ${code}`, `= ${formatRate(rate, locale)} TND`);
      }
    }
  }

  const updatedAt = state.ratesUpdatedAt;
  if (Number.isFinite(updatedAt)) {
    const stale = isStale(updatedAt);
    const age = formatAge(updatedAt, Date.now(), locale);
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
    appendEmptyRow(list, t('quick.invalid'));
    return;
  }

  let added = 0;
  for (const code of state.settings.currencies) {
    const value = convertAmount(amount, state.rates, code);
    if (value === null) continue;
    appendRateRow(
      list,
      `₺${formatMoney(amount, locale)}`,
      `≈ ${formatMoney(value, locale)} ${code}`,
    );
    added += 1;
  }

  if (added === 0) {
    appendEmptyRow(list, t('quick.unavailable'));
  }
}

function appendRateRow(list, label, value) {
  const row = document.createElement('div');
  row.className = 'rate-row';

  const term = document.createElement('dt');
  term.textContent = label;

  const description = document.createElement('dd');
  description.textContent = value;

  row.append(term, description);
  list.append(row);
}

function appendEmptyRow(list, text) {
  const row = document.createElement('div');
  row.className = 'rate-row empty';

  const term = document.createElement('dt');
  term.textContent = text;

  row.append(term);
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
  return CURRENCIES.map((currency) => currency.code).filter(
    (code) => currencyInputs.get(code)?.checked,
  );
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
  if (
    state.rates &&
    Object.keys(state.rates).length > 0 &&
    !isStale(state.ratesUpdatedAt)
  ) {
    return;
  }

  await refreshRates(false, { silent: true });
}

async function refreshRates(force, options = {}) {
  const silent = options.silent === true;

  elements.refresh.disabled = true;
  elements.refresh.textContent = t('rates.refreshing');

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
    } else if (!state.rates || Object.keys(state.rates).length === 0) {
      showStatus(t('rates.noConnection'), 'warning');
    }
  } catch (error) {
    console.error('Convertili: rate refresh request failed', error);
    if (!silent) showStatus(t('rates.refreshError'), 'error');
  } finally {
    elements.refresh.disabled = false;
    elements.refresh.textContent = t('rates.refresh');
  }
}

function installStorageListener() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      let changed = false;
      const next = {
        rates: state.rates,
        updatedAt: state.ratesUpdatedAt,
        source: state.ratesSource,
      };

      if (STORAGE_KEYS.rates in changes) {
        next.rates = changes[STORAGE_KEYS.rates].newValue ?? {};
        changed = true;
      }
      if (STORAGE_KEYS.ratesUpdatedAt in changes) {
        next.updatedAt = changes[STORAGE_KEYS.ratesUpdatedAt].newValue;
        changed = true;
      }
      if (STORAGE_KEYS.ratesSource in changes) {
        next.source = changes[STORAGE_KEYS.ratesSource].newValue ?? '';
        changed = true;
      }
      if (changed) applyRates(next);
      return;
    }

    if (areaName !== 'sync') return;

    const relevant =
      STORAGE_KEYS.enabled in changes ||
      STORAGE_KEYS.currencies in changes ||
      STORAGE_KEYS.displayMode in changes;
    if (!relevant) return;

    const snapshot = settingsToStorage(state.settings);
    for (const [key, change] of Object.entries(changes)) {
      snapshot[key] = change.newValue;
    }
    state.settings = settingsFromStorage(snapshot);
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

    let response = null;
    try {
      response = await chrome.tabs.sendMessage(state.activeTabId, {
        type: 'site:status',
      });
    } catch {
      response = null;
    }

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

    let knownSite = null;
    try {
      knownSite = detectSite(new URL(tab.url).hostname);
    } catch {
      knownSite = null;
    }
    state.activeTabSite = knownSite;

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
