import { applyAccent } from '../content/ui.js';
import {
  COMMAND_TOGGLE,
  CROSS_RATES,
  DEFAULT_CURRENCIES,
  MESSAGES,
  RATE_FRESHNESS_LOW,
  REFERENCE_CURRENCIES,
  RATE_PROVIDER_STALE_MS,
  REPORT_ISSUE_URL,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { currencyName } from '../shared/currencies.js';
import { createElement, localizeDocument } from '../shared/dom.js';
import { createGlassRing } from '../shared/glass-ring.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { parseAmountInput } from '../shared/price-parser.js';
import {
  RATE_STORAGE_KEYS,
  applyRateChanges,
  buildConversions,
  crossRate,
  formatAge,
  formatFee,
  formatMoney,
  freshnessLeft,
  hasRates,
  isStale,
  rateCredit,
  ratesFromStorage,
  ratesPublishedAt,
  tryPerUnit,
} from '../shared/rates.js';
import {
  applySettingsChanges,
  normalizeFeePercent,
  settingsFromStorage,
  settingsToStorage,
} from '../shared/settings.js';
import {
  detectSite,
  originPattern,
  patternLabel,
  rememberedOrigins,
  siteName,
} from '../shared/sites.js';
import { createCurrencyPicker } from './currency-picker.js';
import { browserName, buildReport } from './report.js';

const TOAST_MS = 2600;
// After injecting a bundle, poll the tab until it reports a site. The bundle
// may still be reading settings and rates on the first check.
const CONVERT_CHECK_DELAYS_MS = [300, 500];
const REPORT_OPEN_DELAY_MS = 1200;

const { t, locale, rtl } = createTranslator(detectLocale());

/** @param {string} id */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {Parameters<typeof createElement>[2]} [options]
 * @param {Parameters<typeof createElement>[3]} [children]
 */
const el = (tag, options, children) => createElement(document, tag, options, children);

const elements = {
  toggle: /** @type {HTMLInputElement} */ (byId('enableToggle')),
  pageActions: byId('pageActions'),
  convertPage: /** @type {HTMLButtonElement} */ (byId('convertPage')),
  alwaysRow: byId('alwaysRow'),
  alwaysToggle: /** @type {HTMLInputElement} */ (byId('alwaysToggle')),
  alwaysLabel: byId('alwaysLabel'),
  sitesSection: byId('sitesSection'),
  sitesCount: byId('sitesCount'),
  sitesList: byId('sitesList'),
  amount: /** @type {HTMLInputElement} */ (byId('amountInput')),
  quickResults: byId('quickResults'),
  lastUpdated: byId('lastUpdated'),
  refresh: /** @type {HTMLButtonElement} */ (byId('refreshRates')),
  exchanges: byId('exchangeRates'),
  rateCredit: /** @type {HTMLAnchorElement} */ (byId('rateCredit')),
  currencyCount: byId('currencyCount'),
  fee: /** @type {HTMLInputElement} */ (byId('feeInput')),
  /** @type {NodeListOf<HTMLInputElement>} */
  displayInputs: document.querySelectorAll('input[name="displayMode"]'),
  /** @type {NodeListOf<HTMLInputElement>} */
  accentInputs: document.querySelectorAll('input[name="accent"]'),
  accentName: byId('accentName'),
  siteStatus: byId('siteStatus'),
  shortcut: byId('shortcutHint'),
  report: byId('reportProblem'),
  version: byId('version'),
  toast: byId('statusNotification'),
};

const state = {
  settings: settingsFromStorage({}),
  rates: ratesFromStorage({}),
  /** @type {chrome.tabs.Tab|null} */
  activeTab: null,
  /** @type {SiteStatus|null} */
  siteStatus: null,
  /** @type {string|null} match pattern offered by "Always convert on …" */
  alwaysPattern: null,
  converting: false,
  /** @type {ReturnType<typeof setTimeout>|undefined} */
  toastTimer: undefined,
};

// Around the refresh button: how long the rates stay fresh.
const freshnessRing = createGlassRing(document, { size: 36, stroke: 4, small: true });
elements.refresh.prepend(freshnessRing.element);

void init();

async function init() {
  try {
    localizeStatic();
    bindEvents();
    await loadState();
    render();
    renderVersion();
    void renderShortcut();
    installStorageListener();
    installPermissionListener();
    await Promise.all([updateSiteStatus(), renderRememberedSites()]);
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
  localizeDocument(document, t);
}

const currencyPicker = createCurrencyPicker({
  document,
  chips: byId('currencyChips'),
  toggle: /** @type {HTMLButtonElement} */ (byId('addCurrency')),
  picker: byId('currencyPicker'),
  search: /** @type {HTMLInputElement} */ (byId('currencySearch')),
  options: byId('currencyOptions'),
  noMatch: byId('currencyNoMatch'),
  count: elements.currencyCount,
  t,
  locale,
  onChange: (currencies) => {
    state.settings = { ...state.settings, currencies };
    renderQuickConvert();
    void persistSettings();
  },
  notify: showToast,
});

function bindEvents() {
  elements.toggle.addEventListener('change', onToggleChange);
  elements.refresh.addEventListener('click', () => void refreshRates({ force: true }));
  elements.amount.addEventListener('input', renderQuickConvert);
  elements.convertPage.addEventListener('click', () => void convertCurrentPage());
  elements.alwaysToggle.addEventListener('change', onAlwaysChange);
  elements.report.addEventListener('click', () => void reportProblem());
  elements.fee.addEventListener('input', onFeeInput);
  elements.fee.addEventListener('change', onFeeChange);
  for (const input of elements.displayInputs) {
    input.addEventListener('change', onDisplayModeChange);
  }
  for (const input of elements.accentInputs) {
    input.addEventListener('change', onAccentChange);
  }
}

async function loadState() {
  const [sync, local] = await Promise.all([
    chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
    chrome.storage.local.get([...RATE_STORAGE_KEYS]),
  ]);
  state.settings = settingsFromStorage(sync);
  state.rates = ratesFromStorage(local);
}

function installPermissionListener() {
  const refresh = () => void Promise.all([renderRememberedSites(), updateSiteStatus()]);
  chrome.permissions.onAdded.addListener(refresh);
  chrome.permissions.onRemoved.addListener(refresh);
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
  const { enabled, currencies, displayMode, feePercent } = state.settings;
  elements.toggle.checked = enabled;
  currencyPicker.setSelected(currencies);
  for (const input of elements.displayInputs) input.checked = input.value === displayMode;
  renderAccent();
  // Leave the field alone while it is being typed in ("2," is not yet "2,5").
  if (document.activeElement !== elements.fee) elements.fee.value = feePercent > 0 ? String(feePercent) : '';
}

function renderAccent() {
  const { accent } = state.settings;
  for (const input of elements.accentInputs) input.checked = input.value === accent;
  elements.accentName.textContent = t(`accent.${accent}`);
  applyAccent(document.documentElement, accent);
}

/** Reference rates stay visible regardless of the selected currencies. */
function renderRates() {
  currencyPicker.setAvailable([
    ...DEFAULT_CURRENCIES,
    ...state.settings.currencies,
    ...Object.keys(state.rates.rates),
  ]);
  const tryRows = [];
  for (const code of REFERENCE_CURRENCIES) {
    const rate = tryPerUnit(state.rates.rates, code);
    if (rate !== null) tryRows.push([`1 ${code}`, `= ${formatMoney(rate, locale)} TRY`]);
  }
  const crossRows = [];
  for (const [from, to] of CROSS_RATES) {
    const rate = crossRate(state.rates.rates, from, to);
    if (rate !== null) crossRows.push([`1 ${from}`, `= ${formatMoney(rate, locale)} ${to}`]);
  }

  elements.exchanges.replaceChildren(
    ...(tryRows.length === 0
      ? [notice(t('rates.unavailable'))]
      : [tryRows, crossRows].filter((rows) => rows.length > 0).map(rateList)),
  );
  const credit = rateCredit(state.rates);
  elements.rateCredit.textContent = t('rates.credit', { provider: credit.name });
  elements.rateCredit.href = credit.url;
  renderFreshness();
}

/**
 * The caption shows when the provider published the rates; the tooltip shows
 * when Convertili last fetched them. Rates are stale when either is too old.
 */
function renderFreshness() {
  const label = elements.lastUpdated;
  const { updatedAt, source } = state.rates;
  const publishedAt = ratesPublishedAt(state.rates);

  if (!Number.isFinite(publishedAt)) {
    freshnessRing.set(0);
    label.textContent = t('rates.notDownloaded');
    label.removeAttribute('title');
    setTone(label, null);
    return;
  }

  const now = Date.now();
  const left = freshnessLeft(state.rates, now);
  const stale = isStale(updatedAt, now) || isStale(publishedAt, now, RATE_PROVIDER_STALE_MS);
  const age = (timestamp) => formatAge(timestamp, now, locale, 'short');
  label.textContent = t('rates.updated', { age: age(publishedAt) }) + (stale ? ` · ${t('rates.stale')}` : '');
  label.title = [
    Number.isFinite(updatedAt) ? t('rates.checked', { age: age(updatedAt) }) : '',
    source ? t('rates.source', { source }) : '',
  ].filter(Boolean).join(' · ');
  setTone(label, stale ? 'warning' : null);
  freshnessRing.set(left, left < RATE_FRESHNESS_LOW ? 'warning' : 'success');
}

function renderQuickConvert() {
  const raw = elements.amount.value.trim();
  elements.quickResults.replaceChildren(...(raw ? [quickResult(raw)] : []));
}

/** @param {string} raw */
function quickResult(raw) {
  const amount = parseAmountInput(raw);
  if (amount === null) return notice(t('quick.invalid'));

  const { currencies, feePercent } = state.settings;
  const conversions = buildConversions(amount, state.rates.rates, currencies, locale, feePercent);
  if (conversions.length === 0) return notice(t('quick.unavailable'));

  const list = rateList(
    conversions.map(({ code, formatted }) => [currencyName(code, locale), `≈ ${formatted} ${code}`]),
  );
  if (feePercent <= 0) return list;
  const fee = el('p', { className: 'caption', text: t('fee.included', { fee: formatFee(feePercent, locale) }) });
  return el('div', {}, [list, fee]);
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

/** Saved on every keystroke: closing the popup never fires `change`. */
function onFeeInput() {
  const feePercent = normalizeFeePercent(elements.fee.value);
  if (feePercent === state.settings.feePercent) return;
  state.settings = { ...state.settings, feePercent };
  renderQuickConvert();
  void persistSettings();
}

/** The user is done: show the fee as it was understood. */
function onFeeChange() {
  onFeeInput();
  const { feePercent } = state.settings;
  elements.fee.value = feePercent > 0 ? String(feePercent) : '';
  showToast(t('status.feeSaved', { fee: formatFee(feePercent, locale) }), 'success');
}

/** @param {Event} event */
function onDisplayModeChange(event) {
  const { value } = /** @type {HTMLInputElement} */ (event.target);
  state.settings = { ...state.settings, displayMode: value === 'full' ? 'full' : 'compact' };
  void persistSettings();
}

/** @param {Event} event */
function onAccentChange(event) {
  const { value } = /** @type {HTMLInputElement} */ (event.target);
  state.settings = { ...state.settings, accent: value };
  renderAccent();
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

/** @param {import('../shared/rates.js').RateSnapshot} snapshot */
function setRates(snapshot) {
  state.rates = snapshot;
  renderRates();
  renderQuickConvert();
}

/** @param {Record<string, chrome.storage.StorageChange>} changes */
function onRatesStored(changes) {
  const next = applyRateChanges(state.rates, changes);
  if (next) setRates(next);
}

async function ensureRates() {
  if (hasRates(state.rates) && !isStale(state.rates.updatedAt)) return;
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
      // The service worker also writes storage, so onRatesStored usually got
      // here first; reading the response covers a missed storage event.
      const { rates, updatedAt, providerUpdatedAt, source } = state.rates;
      setRates(ratesFromStorage({
        [STORAGE_KEYS.rates]: response.rates ?? rates,
        [STORAGE_KEYS.ratesUpdatedAt]: response.updatedAt ?? updatedAt,
        [STORAGE_KEYS.ratesProviderUpdatedAt]: response.providerUpdatedAt ?? providerUpdatedAt,
        [STORAGE_KEYS.ratesSource]: response.source ?? source,
      }));
      if (!silent) showToast(t('status.ratesUpdated'), 'success');
    } else if (!silent) {
      // A failed refresh may still return the last good rates.
      showToast(t(response?.rates ? 'rates.refreshFailed' : 'rates.refreshError'), 'danger');
    } else if (!hasRates(state.rates)) {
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

/**
 * Status reply from the content runtime in the active tab, or null when
 * Convertili is not running there.
 *
 * @typedef {{
 *   site: string,
 *   enabled: boolean,
 *   active: boolean,
 *   candidates?: number,
 *   conversions?: number,
 *   fallbackPanel?: boolean,
 * }} SiteStatus
 */

/** @returns {Promise<boolean>} whether Convertili is running in the active tab */
async function updateSiteStatus() {
  const tab = await queryActiveTab();
  const status = tab ? await querySite(tab.id) : null;
  state.activeTab = tab;
  state.siteStatus = status;

  const builtIn = siteFromUrl(tab?.url);
  const pattern = builtIn ? null : originPattern(tab?.url);
  const always = pattern ? await hasSiteAccess(pattern) : false;
  state.alwaysPattern = pattern;

  if (status) {
    const name = status.site === 'generic' ? t('sites.generic') : siteName(status.site);
    const { enabled } = state.settings;
    if (enabled && foundNoPrices(status)) setSiteStatus(t('sites.noPrices'), 'warning');
    else setSiteStatus(t(enabled ? 'sites.active' : 'sites.paused', { site: name }), enabled ? 'success' : null);
  } else {
    setSiteStatus(t('sites.notActive'), null);
  }
  renderPageActions({
    canConvert: !status && state.settings.enabled && /^https?:/i.test(tab?.url ?? ''),
    host: pattern ? new URL(tab.url).hostname : null,
    always,
  });
  return Boolean(status);
}

/**
 * Convertili runs in the page but had nothing to convert. Without rates
 * nothing converts anywhere, which the rates section already explains.
 *
 * @param {SiteStatus} status
 */
function foundNoPrices(status) {
  return status.active && status.conversions === 0 && !status.fallbackPanel && hasRates(state.rates);
}

async function queryActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return typeof tab?.id === 'number' ? tab : null;
  } catch {
    return null;
  }
}

/**
 * @param {number} tabId
 * @returns {Promise<SiteStatus|null>}
 */
async function querySite(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { type: MESSAGES.siteStatus });
    return response?.site ? response : null;
  } catch {
    return null;
  }
}

/** @param {string} pattern */
async function hasSiteAccess(pattern) {
  try {
    return await chrome.permissions.contains({ origins: [pattern] });
  } catch {
    return false;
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
    if (!converted) showToast(t('sites.convertError'), 'danger');
    else if (foundNoPrices(state.siteStatus)) showToast(t('sites.noPrices'), 'warning');
    else showToast(t('status.pageConverted'), 'success');
  } catch (error) {
    console.error('Convertili: could not convert this page', error);
    showToast(t('sites.convertError'), 'danger');
  } finally {
    state.converting = false;
    elements.convertPage.disabled = false;
    elements.convertPage.textContent = t('sites.convertPage');
  }
}

/**
 * "Always convert on <site>". The permission request must run inside the
 * click's user gesture, so it is the first thing this handler does. The
 * service worker registers the script and converts open tabs when Chrome
 * grants access, even if the popup closes during the prompt.
 */
function onAlwaysChange() {
  const pattern = state.alwaysPattern;
  const input = elements.alwaysToggle;
  if (!pattern) return;
  const site = new URL(pattern.replace('/*', '/')).hostname;
  const enable = input.checked;
  const change = enable
    ? chrome.permissions.request({ origins: [pattern] })
    : chrome.permissions.remove({ origins: [pattern] });

  void change
    .then(async (applied) => {
      if (!applied) {
        input.checked = !enable;
        if (enable) showToast(t('status.alwaysDenied'), 'warning');
        return;
      }
      showToast(t(enable ? 'status.alwaysOn' : 'status.alwaysOff', { site }), 'success');
      if (enable) await waitForConversion();
    })
    .catch((error) => {
      console.error('Convertili: could not change site access', error);
      input.checked = !enable;
      showToast(t('status.alwaysDenied'), 'danger');
    });
}

/** The "Always converted" list: every remembered site, each removable. */
async function renderRememberedSites() {
  let patterns = [];
  try {
    const { origins = [] } = await chrome.permissions.getAll();
    patterns = rememberedOrigins(origins, chrome.runtime.getManifest());
  } catch {
    // Without the permissions API the list stays hidden.
  }
  elements.sitesSection.hidden = patterns.length === 0;
  elements.sitesCount.textContent = patterns.length === 1
    ? t('sites.countOne')
    : t('sites.count', { count: patterns.length });
  elements.sitesList.replaceChildren(...patterns.map(rememberedSiteItem));
}

/** @param {string} pattern */
function rememberedSiteItem(pattern) {
  const site = patternLabel(pattern);
  const label = t('sites.remove', { site });
  const remove = el('button', {
    className: 'btn btn--icon btn--small',
    text: '×',
    attrs: { type: 'button', 'aria-label': label, title: label },
  });
  remove.addEventListener('click', () => void forgetSite(pattern, site));
  return el('li', { className: 'site-list__item' }, [el('span', { className: 'truncate', text: site }), remove]);
}

/**
 * @param {string} pattern
 * @param {string} site
 */
async function forgetSite(pattern, site) {
  const removed = await chrome.permissions.remove({ origins: [pattern] }).catch(() => false);
  if (removed) showToast(t('status.alwaysOff', { site }), 'success');
  await Promise.all([renderRememberedSites(), updateSiteStatus()]);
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

/**
 * The block under the header: "Convert this page" when Convertili isn't
 * running yet, and "Always convert on <site>" for sites outside the built-in
 * list.
 *
 * @param {{ canConvert: boolean, host: string|null, always: boolean }} options
 */
function renderPageActions({ canConvert, host, always }) {
  elements.convertPage.hidden = !canConvert;
  elements.alwaysRow.hidden = !host;
  if (host) {
    elements.alwaysLabel.textContent = t('sites.always', { site: host });
    elements.alwaysToggle.checked = always;
  }
  elements.pageActions.hidden = !canConvert && !host;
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
 * Copy a diagnostics report (counts and settings, no page content) and open
 * the GitHub issue form for the user to paste it into.
 */
async function reportProblem() {
  const report = buildReport({
    version: chrome.runtime.getManifest().version,
    url: state.activeTab?.url,
    status: state.siteStatus,
    settings: state.settings,
    rates: state.rates,
    browser: browserName(navigator.userAgent),
    locale,
  });
  try {
    await navigator.clipboard.writeText(report);
  } catch (error) {
    console.error('Convertili: could not copy the report', error);
    showToast(t('report.failed'), 'danger');
    return;
  }
  showToast(t('report.copied'), 'success');
  // Opening a tab closes the popup; give the toast a moment first.
  setTimeout(() => void chrome.tabs.create({ url: REPORT_ISSUE_URL }), REPORT_OPEN_DELAY_MS);
}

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
