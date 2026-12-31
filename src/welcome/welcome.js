import {
  COMMAND_TOGGLE,
  PRIVACY_URL,
  PROJECT_URL,
  RATE_FRESHNESS_LOW,
  REPORT_ISSUE_URL,
  SITES,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { createElement, localizeDocument } from '../shared/dom.js';
import { createGlassRing } from '../shared/glass-ring.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import {
  RATE_STORAGE_KEYS,
  applyRateChanges,
  buildConversions,
  formatAge,
  formatMoney,
  formatShortAge,
  freshnessLeft,
  hasRates,
  joinConversions,
  rateCredit,
  ratesFromStorage,
  ratesPublishedAt,
} from '../shared/rates.js';
import { applySettingsChanges, settingsFromStorage } from '../shared/settings.js';
import { COPY_FEEDBACK_MS, UI_AUTO_CLASS, UI_CLASS, UI_DARK_CLASS, UI_SELECTOR, applyAccent } from '../content/ui.js';
import { renderKeycaps, shortcutKeys, smallKeycaps } from './keyboard.js';
import { createLauncher } from './launcher.js';
import { observeNavTone } from './nav-tone.js';
import { renderShops, shopEntries } from './shops.js';
import { tiltCards } from './tilt.js';

// Shown until the first real rates arrive (the service worker fetches them
// right after install).
const EXAMPLE_RATES = Object.freeze({ EUR: 50, USD: 43, TND: 14.6 });
const EXAMPLE_PRICE = 3499;
const DEFAULT_SHORTCUT = 'Alt+Shift+C';

const { t, locale, rtl } = createTranslator(detectLocale());
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const el = (tag, options, children) => createElement(document, tag, options, children);

let settings = settingsFromStorage({});
let snapshot = ratesFromStorage({});
const currentRates = () => (hasRates(snapshot)
  ? { rates: snapshot.rates, example: false }
  : { rates: EXAMPLE_RATES, example: true });

document.documentElement.lang = locale;
document.documentElement.dir = rtl ? 'rtl' : 'ltr';
document.title = t('welcome.title');
localizeDocument(document, t);
setLinks();

const shops = shopEntries(SITES, t);
const launcher = createLauncher({
  document,
  input: /** @type {HTMLInputElement} */ (byId('launcherInput')),
  tabs: /** @type {HTMLButtonElement[]} */ ([...document.querySelectorAll('.launcher__tab')]),
  list: byId('launcherList'),
  note: byId('launcherNote'),
  status: byId('launcherStatus'),
  actionHint: byId('launcherAction'),
  t,
  locale,
  getRates: currentRates,
  shops,
  copyText,
  openUrl: (url) => window.open(url, '_blank', 'noopener'),
});
renderShops({ document, filters: byId('shopFilters'), grid: byId('shopGrid'), entries: shops, t });
renderDemos();
const freshnessRing = createGlassRing(document, { size: 112, stroke: 13 });
byId('freshnessRing').replaceWith(freshnessRing.element);
observeNavTone(document, byId('nav'));
tiltCards(document);
byId('tryLauncher').addEventListener('click', () => byId('launcherInput').focus({ preventScroll: true }));
void init();

async function init() {
  const keys = shortcutKeys((await readShortcut()) || DEFAULT_SHORTCUT);
  byId('heroKeys').replaceChildren(...smallKeycaps(document, keys));
  renderKeycaps(document, byId('keycaps'), keys);

  try {
    const [local, sync] = await Promise.all([
      chrome.storage.local.get([...RATE_STORAGE_KEYS]),
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
    ]);
    snapshot = ratesFromStorage(local);
    settings = settingsFromStorage(sync);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync') {
        settings = applySettingsChanges(settings, changes) ?? settings;
        renderAccent();
        return;
      }
      const next = area === 'local' ? applyRateChanges(snapshot, changes) : null;
      if (!next) return;
      snapshot = next;
      launcher.render();
      renderFreshness();
    });
  } catch {
    // Outside the extension (previews) the example rates and graphite stay.
  }
  launcher.render();
  renderFreshness();
  renderAccent();
}

/** The page and its example conversions use the accent picked in the popup. */
function renderAccent() {
  for (const root of document.querySelectorAll(UI_SELECTOR)) applyAccent(root, settings.accent);
}

function setLinks() {
  byId('reportLink').setAttribute('href', REPORT_ISSUE_URL);
  byId('sourceLink').setAttribute('href', PROJECT_URL);
  byId('privacyLink').setAttribute('href', PRIVACY_URL);
  try {
    byId('version').textContent = `v${chrome.runtime.getManifest().version}`;
  } catch {
    byId('version').textContent = '';
  }
}

async function readShortcut() {
  try {
    const commands = await chrome.commands.getAll();
    return commands.find((command) => command.name === COMMAND_TOGGLE)?.shortcut ?? '';
  } catch {
    return '';
  }
}

/** Real conversion chips, with the same classes the content script uses. */
function renderDemos() {
  const conversions = buildConversions(EXAMPLE_PRICE, EXAMPLE_RATES, Object.keys(EXAMPLE_RATES), locale);
  const label = `(≈ ${joinConversions(conversions, ' · ')})`;
  const compact = `(≈ ${conversions[0].formatted} ${conversions[0].code} +${conversions.length - 1})`;
  const chip = (text, ...classes) => el('span', { className: [UI_CLASS, 'convertili-conversion', ...classes].join(' '), text });

  byId('examplePrice').textContent = `${formatMoney(EXAMPLE_PRICE, locale)} TL`;
  byId('exampleChip').replaceChildren(chip(label, UI_AUTO_CLASS));
  byId('lightChip').replaceChildren(chip(compact, 'convertili-conversion--compact'));
  byId('darkChip').replaceChildren(chip(compact, 'convertili-conversion--compact', UI_DARK_CLASS));
  byId('alwaysDemo').textContent = t('sites.always', { site: 'example.com' });

  const copyButton = el('button', {
    className: `${UI_CLASS} ${UI_AUTO_CLASS} convertili-conversion`,
    text: label,
    attrs: { type: 'button' },
  });
  let timer;
  copyButton.addEventListener('click', async () => {
    if (!(await copyText(joinConversions(conversions, ' | ')))) return;
    clearTimeout(timer);
    copyButton.classList.add('convertili-conversion--copied');
    copyButton.textContent = t('conversion.copied');
    timer = setTimeout(() => {
      copyButton.classList.remove('convertili-conversion--copied');
      copyButton.textContent = label;
    }, COPY_FEEDBACK_MS);
  });
  byId('copyDemo').replaceChildren(copyButton);
}

function renderFreshness() {
  const credit = rateCredit(snapshot);
  byId('rateCredit').textContent = t('rates.credit', { provider: credit.name });
  byId('rateCredit').setAttribute('href', credit.url);

  const badge = byId('freshness');
  const publishedAt = ratesPublishedAt(snapshot);
  if (!hasRates(snapshot) || !Number.isFinite(publishedAt)) {
    badge.textContent = t('welcome.launcher.example');
    badge.dataset.tone = 'warning';
    freshnessRing.set(0);
    freshnessRing.hub.textContent = '';
    return;
  }
  const age = formatAge(publishedAt, Date.now(), locale, 'short');
  badge.textContent = [t('rates.updated', { age }), snapshot.source].filter(Boolean).join(' · ');
  badge.dataset.tone = 'success';
  const left = freshnessLeft(snapshot);
  freshnessRing.set(left, left < RATE_FRESHNESS_LOW ? 'warning' : 'success');
  freshnessRing.hub.textContent = formatShortAge(publishedAt, Date.now(), locale);
}

/** @param {string} text */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
