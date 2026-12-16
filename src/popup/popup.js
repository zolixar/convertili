import {
  COMMAND_TOGGLE,
  CROSS_RATES,
  CURRENCY_CODES,
  CURRENCY_SYMBOLS,
  MESSAGES,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { createElement } from '../shared/dom.js';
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

const TOAST_MS = 2200;
// After injecting a bundle, poll the tab until it reports a site. The bundle
// may still be reading settings and rates on the first check.
const CONVERT_CHECK_DELAYS_MS = [300, 500];
const RATE_KEYS = [STORAGE_KEYS.rates, STORAGE_KEYS.ratesUpdatedAt, STORAGE_KEYS.ratesSource];

const { t, locale, rtl } = createTranslator(detectLocale());

const byId = (id) => document.getElementById(id);
const el = (tag, options, children) => createElement(document, tag, options, children);

const elements = {
  toggle: byId('enableToggle'),
  pageActions: byId('pageActions'),
  convertPage: byId('convertPage'),
  amount: byId('amountInput'),
  quickResults: byId('quickResults'),
  lastUpdated: byId('lastUpdated'),
  refresh: byId('refreshRates'),
  exchanges: byId('exchangeRates'),
  currencyOptions: byId('currencyOptions'),
  currencyCount: byId('currencyCount'),
  displayInputs: document.querySelectorAll('input[name="displayMode"]'),
  siteStatus: byId('siteStatus'),
  shortcut: byId('shortcutHint'),
  version: byId('version'),
  toast: byId('statusNotification'),
};

/** @type {Map<string, HTMLInputElement>} */
const currencyInputs = new Map();

const state = {
  settings: settingsFromStorage({}),
  /** @type {Record<string, number>} */
  rates: {},
  /** @type {number|undefined} */
  ratesUpdatedAt: undefined,
  ratesSource: '',
  /** @type {{ id: number, url?: string }|null} */
  activeTab: null,
  converting: false,
  toastTimer: 0,
};

void init();

async function init() {
  try {
    localizeStatic();
    buildCurrencyChips();
    bindEvents();
    await loadState();
    render();
    renderVersion();
    void renderShortcut();
    installStorageListener();
    await updateSiteStatus();
    void ensureRates();
  } catch (error) {
    console.error('Convertili popup failed to initialise', error);
    showToast(t('status.initError'), 'danger');
  }
}

// Setup

function localizeStatic() {
  document.documentElement.lang = locale;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  document.title = t('app.title');
  for (const node of document.querySelectorAll('[data-i18n]')) {
    node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll('[data-i18n-aria-label]')) {
    node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel));
  }
  for (const node of document.querySelectorAll('[data-i18n-title]')) {
    node.title = t(node.dataset.i18nTitle);
  }
}

function buildCurrencyChips() {
  const chips = CURRENCY_CODES.map((code) => {
    const name = t(`currency.${code}`);
    const input = el('input', {
      className: 'visually-hidden',
      attrs: { type: 'checkbox', name: 'convertili-currency', value: code },
    });
    input.addEventListener('change', onCurrencyChange);
    currencyInputs.set(code, input);

    return el('label', { className: 'chip', attrs: { title: name } }, [
      input,
      el('span', {
        className: 'chip__symbol',
        text: CURRENCY_SYMBOLS[code] ?? '',
        attrs: { 'aria-hidden': 'true' },
      }),
      el('span', { text: code }),
      el('span', { className: 'visually-hidden', text: name }),
    ]);
  });
  elements.currencyOptions.replaceChildren(...chips);
}

function bindEvents() {
  elements.toggle.addEventListener('change', onToggleChange);
  elements.refresh.addEventListener('click', () => void refreshRates({ force: true }));
  elements.amount.addEventListener('input', renderQuickConvert);
  elements.convertPage.addEventListener('click', () => void convertCurrentPage());
  for (const input of elements.displayInputs) {
    input.addEventListener('change', onDisplayModeChange);
  }
}

async function loadState() {
  const [sync, local] = await Promise.all([
    chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
    chrome.storage.local.get(RATE_KEYS),
  ]);
  state.settings = settingsFromStorage(sync);
  setRates({
    rates: local[STORAGE_KEYS.rates],
    updatedAt: local[STORAGE_KEYS.ratesUpdatedAt],
    source: local[STORAGE_KEYS.ratesSource],
  });
}

function installStorageListener() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') onRatesStored(changes);
    if (areaName === 'sync') onSettingsStored(changes);
  });
}

// Rendering

function render() {
  renderSettings();
  renderRates();
  renderQuickConvert();
}

function renderSettings() {
  const { enabled, currencies, displayMode } = state.settings;
  elements.toggle.checked = enabled;
  for (const [code, input] of currencyInputs) input.checked = currencies.includes(code);
  for (const input of elements.displayInputs) input.checked = input.value === displayMode;
  elements.currencyCount.textContent = t('currencies.count', { count: currencies.length });
}

/** Reference rates stay visible regardless of the selected currencies. */
function renderRates() {
  const tryRows = [];
  for (const code of CURRENCY_CODES) {
    const rate = tryPerUnit(state.rates, code);
    if (rate !== null) tryRows.push([`1 ${code}`, `= ${formatMoney(rate, locale)} TRY`]);
  }
  const crossRows = [];
  for (const [from, to] of CROSS_RATES) {
    const rate = crossRate(state.rates, from, to);
    if (rate !== null) crossRows.push([`1 ${from}`, `= ${formatMoney(rate, locale)} ${to}`]);
  }

  elements.exchanges.replaceChildren(
    ...(tryRows.length === 0
      ? [notice(t('rates.unavailable'))]
      : [tryRows, crossRows].filter((rows) => rows.length > 0).map(rateList)),
  );
  renderFreshness();
}

function renderFreshness() {
  const label = elements.lastUpdated;
  const { ratesUpdatedAt: updatedAt, ratesSource: source } = state;

  if (!Number.isFinite(updatedAt)) {
    label.textContent = t('rates.notDownloaded');
    label.removeAttribute('title');
    setTone(label, null);
    return;
  }

  const stale = isStale(updatedAt);
  const age = formatAge(updatedAt, Date.now(), locale, 'short');
  label.textContent = t('rates.updated', { age }) + (stale ? ` · ${t('rates.stale')}` : '');
  label.title = source ? t('rates.source', { source }) : '';
  setTone(label, stale ? 'warning' : null);
}

function renderQuickConvert() {
  const raw = elements.amount.value.trim();
  elements.quickResults.replaceChildren(...(raw ? [quickResult(raw)] : []));
}

/** @param {string} raw */
function quickResult(raw) {
  const amount = parseAmountInput(raw);
  if (amount === null) return notice(t('quick.invalid'));

  const conversions = buildConversions(amount, state.rates, state.settings.currencies, locale);
  if (conversions.length === 0) return notice(t('quick.unavailable'));

  return rateList(
    conversions.map(({ code, formatted }) => [t(`currency.${code}`), `≈ ${formatted} ${code}`]),
  );
}

/** @param {[label: string, value: string][]} rows */
function rateList(rows) {
  return el(
    'dl',
    { className: 'rate-list' },
    rows.map(([label, value]) =>
      el('div', { className: 'rate-row' }, [el('dt', { text: label }), el('dd', { text: value })]),
    ),
  );
}

/** @param {string} text */
function notice(text) {
  return el('p', { className: 'notice', text });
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
    elements.shortcut.textContent = command?.shortcut || t('shortcut.notSet');
    elements.shortcut.title = t('shortcut.change');
  } catch {
    elements.shortcut.textContent = t('shortcut.notSet');
  }
}

// Settings

function onToggleChange() {
  const enabled = elements.toggle.checked;
  state.settings = { ...state.settings, enabled };
  void persistSettings();
  void updateSiteStatus();
  showToast(t(enabled ? 'status.enabled' : 'status.disabled'), enabled ? 'success' : 'warning');
}

/** @param {Event} event */
function onCurrencyChange(event) {
  const currencies = CURRENCY_CODES.filter((code) => currencyInputs.get(code)?.checked);
  if (currencies.length === 0) {
    /** @type {HTMLInputElement} */ (event.target).checked = true;
    showToast(t('status.keepOne'), 'warning');
    return;
  }
  state.settings = { ...state.settings, currencies };
  renderSettings();
  renderQuickConvert();
  void persistSettings();
}

/** @param {Event} event */
function onDisplayModeChange(event) {
  state.settings = { ...state.settings, displayMode: /** @type {HTMLInputElement} */ (event.target).value };
  void persistSettings();
}

/** @param {Record<string, chrome.storage.StorageChange>} changes */
function onSettingsStored(changes) {
  const next = applySettingsChanges(state.settings, changes);
  if (!next) return;
  state.settings = next;
  renderSettings();
  renderQuickConvert();
  void updateSiteStatus();
}

async function persistSettings() {
  try {
    await chrome.storage.sync.set(settingsToStorage(state.settings));
  } catch (error) {
    console.error('Convertili: could not save settings', error);
    showToast(t('status.saveError'), 'danger');
  }
}

// Rates

/**
 * @param {{ rates?: unknown, updatedAt?: number, source?: string }} next
 */
function setRates({ rates, updatedAt, source }) {
  state.rates = rates && typeof rates === 'object' ? /** @type {Record<string, number>} */ (rates) : {};
  state.ratesUpdatedAt = updatedAt;
  state.ratesSource = source ?? '';
}

function hasRates() {
  return Object.keys(state.rates).length > 0;
}

/** @param {Record<string, chrome.storage.StorageChange>} changes */
function onRatesStored(changes) {
  if (!RATE_KEYS.some((key) => key in changes)) return;
  const valueOf = (key, current) => (key in changes ? changes[key].newValue : current);
  setRates({
    rates: valueOf(STORAGE_KEYS.rates, state.rates),
    updatedAt: valueOf(STORAGE_KEYS.ratesUpdatedAt, state.ratesUpdatedAt),
    source: valueOf(STORAGE_KEYS.ratesSource, state.ratesSource),
  });
  renderRates();
  renderQuickConvert();
}

async function ensureRates() {
  if (hasRates() && !isStale(state.ratesUpdatedAt)) return;
  await refreshRates({ force: false, silent: true });
}

/**
 * @param {{ force: boolean, silent?: boolean }} options
 */
async function refreshRates({ force, silent = false }) {
  setRefreshing(true);
  try {
    const response = await chrome.runtime.sendMessage({
      type: force ? MESSAGES.refreshRates : MESSAGES.ensureRates,
    });

    if (response?.ok) {
      setRates({
        rates: response.rates ?? state.rates,
        updatedAt: response.updatedAt ?? state.ratesUpdatedAt,
        source: response.source ?? state.ratesSource,
      });
      renderRates();
      renderQuickConvert();
      if (!silent) showToast(t('status.ratesUpdated'), 'success');
    } else if (!silent) {
      // A failed refresh may still return the last good rates.
      showToast(t(response?.rates ? 'rates.refreshFailed' : 'rates.refreshError'), 'danger');
    } else if (!hasRates()) {
      showToast(t('rates.noConnection'), 'warning');
    }
  } catch (error) {
    console.error('Convertili: rate refresh request failed', error);
    if (!silent) showToast(t('rates.refreshError'), 'danger');
  } finally {
    setRefreshing(false);
  }
}

/** @param {boolean} busy */
function setRefreshing(busy) {
  const button = elements.refresh;
  button.disabled = busy;
  button.classList.toggle('is-loading', busy);
  button.title = t(busy ? 'rates.refreshing' : 'rates.refresh');
  if (busy) button.setAttribute('aria-busy', 'true');
  else button.removeAttribute('aria-busy');
}

// Active tab

/** @returns {Promise<boolean>} whether Convertili is running in the active tab */
async function updateSiteStatus() {
  const tab = await queryActiveTab();
  state.activeTab = tab;
  const site = tab ? await querySite(tab.id) : null;

  if (site) {
    const name = site === 'generic' ? t('sites.generic') : siteName(site);
    const { enabled } = state.settings;
    setSiteStatus(t(enabled ? 'sites.active' : 'sites.paused', { site: name }), enabled ? 'success' : 'warning');
    setConvertPageVisible(false);
    return true;
  }

  setSiteStatus(t('sites.notActive'), null);
  setConvertPageVisible(state.settings.enabled && /^https?:/i.test(tab?.url ?? ''));
  return false;
}

async function queryActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return typeof tab?.id === 'number' ? tab : null;
  } catch {
    return null;
  }
}

/** @param {number} tabId */
async function querySite(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { type: MESSAGES.siteStatus });
    return response?.site ?? null;
  } catch {
    return null;
  }
}

/**
 * Inject the right content bundle into the active tab: the built-in one for
 * a supported site whose tab predates the install, otherwise the generic one.
 */
async function convertCurrentPage() {
  const tab = state.activeTab;
  if (state.converting || !tab) return;

  state.converting = true;
  elements.convertPage.disabled = true;
  elements.convertPage.textContent = t('sites.converting');

  try {
    const target = { tabId: tab.id };
    const bundle = siteFromUrl(tab.url) ? 'content.js' : 'generic.js';
    await chrome.scripting.insertCSS({ target, files: ['styles.css'] });
    await chrome.scripting.executeScript({ target, files: [bundle] });

    const converted = await waitForConversion();
    showToast(
      t(converted ? 'status.pageConverted' : 'sites.convertError'),
      converted ? 'success' : 'danger',
    );
  } catch (error) {
    console.error('Convertili: could not convert this page', error);
    showToast(t('sites.convertError'), 'danger');
  } finally {
    state.converting = false;
    elements.convertPage.disabled = false;
    elements.convertPage.textContent = t('sites.convertPage');
  }
}

async function waitForConversion() {
  for (const delay of CONVERT_CHECK_DELAYS_MS) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    if (await updateSiteStatus()) return true;
  }
  return false;
}

/** @param {string|undefined} url */
function siteFromUrl(url) {
  try {
    return detectSite(new URL(url ?? '').hostname);
  } catch {
    return null;
  }
}

/** @param {boolean} visible */
function setConvertPageVisible(visible) {
  elements.pageActions.hidden = !visible;
}

/**
 * @param {string} text
 * @param {'success'|'warning'|null} tone
 */
function setSiteStatus(text, tone) {
  elements.siteStatus.textContent = text;
  setTone(elements.siteStatus, tone);
}

// Feedback

/**
 * @param {HTMLElement} element
 * @param {'success'|'warning'|'danger'|null} tone
 */
function setTone(element, tone) {
  if (tone) element.dataset.tone = tone;
  else delete element.dataset.tone;
}

/**
 * @param {string} message
 * @param {'success'|'warning'|'danger'} [tone]
 */
function showToast(message, tone = 'success') {
  const toast = elements.toast;
  clearTimeout(state.toastTimer);
  toast.textContent = message;
  setTone(toast, tone);
  toast.classList.remove('is-visible');
  // Flush styles so a repeated message animates in again.
  void toast.offsetWidth;
  toast.classList.add('is-visible');
  state.toastTimer = setTimeout(() => toast.classList.remove('is-visible'), TOAST_MS);
}
