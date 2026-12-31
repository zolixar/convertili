/**
 * Shared constants for the extension. Keep this module free of browser APIs so
 * it can be imported by the content script, service worker, popup, and tests.
 */

export const STORAGE_KEYS = Object.freeze({
  enabled: 'convertili_enabled',
  currencies: 'convertili_currencies',
  displayMode: 'convertili_display_mode',
  feePercent: 'convertili_fee_percent',
  accent: 'convertili_accent',
  settingsVersion: 'convertili_settings_version',
  rates: 'convertili_rates',
  ratesUpdatedAt: 'convertili_rates_updated_at',
  ratesProviderUpdatedAt: 'convertili_rates_provider_updated_at',
  ratesSource: 'convertili_rates_source',
});

// Sync keys from older settings schemas, removed on upgrade.
export const LEGACY_SYNC_KEYS = Object.freeze(['convertili_sites']);

export const SETTINGS_VERSION = 6;

export const DISPLAY_MODES = Object.freeze(['compact', 'full']);
export const DEFAULT_DISPLAY_MODE = 'compact';

// Colour of conversions and filled controls. Every name except the default has
// a `.convertili-ui--accent-<name>` block in tokens.css, and every name an
// `accent.<name>` string. No red: that is the logo's and the errors'.
export const ACCENTS = Object.freeze(['graphite', 'blue', 'green', 'purple', 'pink', 'orange']);
export const DEFAULT_ACCENT = 'graphite';

export const RATE_CACHE_MS = 60 * 60 * 1000;
export const RATE_STALE_MS = 24 * 60 * 60 * 1000;
// The provider publishes daily, so its own timestamp is up to a day old even
// when everything works. Older than this means it stopped publishing.
export const RATE_PROVIDER_STALE_MS = 48 * 60 * 60 * 1000;
// Below this share of their useful life, the freshness ring turns amber.
export const RATE_FRESHNESS_LOW = 0.25;
export const RATE_ALARM = 'convertili-rates';
export const RATE_ALARM_PERIOD_MINUTES = 15;
export const RATE_ENDPOINT = 'https://open.er-api.com/v6/latest/TRY';
export const RATE_SOURCE = 'open.er-api.com';
// Used only when the primary provider fails. Keyless, open source, served
// with permissive CORS, so it needs no host permission.
export const FALLBACK_RATE_ENDPOINT =
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json';
export const FALLBACK_RATE_SOURCE = 'currency-api (jsDelivr)';
// Shown wherever rates are listed. The primary provider's free endpoint
// requires a visible link: https://www.exchangerate-api.com/docs/free
export const RATE_CREDITS = Object.freeze({
  [RATE_SOURCE]: { name: 'Exchange Rate API', url: 'https://www.exchangerate-api.com' },
  [FALLBACK_RATE_SOURCE]: { name: 'currency-api', url: 'https://github.com/fawazahmed0/exchange-api' },
});
export const RATE_FETCH_TIMEOUT_MS = 10_000;

// Any ISO 4217 code the rate provider returns can be selected; names and
// symbols come from Intl (see currencies.js).
export const DEFAULT_CURRENCIES = Object.freeze(['EUR', 'USD', 'TND']);
// Reference rates the popup always shows, whatever is selected.
export const REFERENCE_CURRENCIES = DEFAULT_CURRENCIES;
export const MAX_CURRENCIES = 6;
// Symbols Intl renders poorly or ambiguously.
export const CURRENCY_SYMBOLS = Object.freeze({ EUR: '€', USD: '$', TND: 'DT' });

// Card fee markup added to every conversion, in percent.
export const MAX_FEE_PERCENT = 10;
// Reference cross rates shown in the popup, as [from, to] pairs.
export const CROSS_RATES = Object.freeze([['EUR', 'TND'], ['USD', 'TND']]);

export const SITES = Object.freeze([
  { id: 'trendyol', name: 'Trendyol', hostname: 'trendyol.com' },
  { id: 'hepsiburada', name: 'Hepsiburada', hostname: 'hepsiburada.com' },
  { id: 'n11', name: 'N11', hostname: 'n11.com' },
  { id: 'akakce', name: 'Akakce', hostname: 'akakce.com' },
  { id: 'sahibinden', name: 'Sahibinden', hostname: 'sahibinden.com' },
]);

export const COMMAND_TOGGLE = 'toggle-conversion';
export const CONTEXT_MENU_CONVERT = 'convertili-convert-selection';

export const PROJECT_URL = 'https://github.com/zolixar/convertili';
export const PRIVACY_URL = `${PROJECT_URL}/blob/main/PRIVACY.md`;
// "Report a problem" opens this issue form; the popup copies the report first.
export const REPORT_ISSUE_URL = `${PROJECT_URL}/issues/new?template=broken-page.md`;

// chrome.runtime / chrome.tabs message types.
export const MESSAGES = Object.freeze({
  ensureRates: 'rates:ensure',
  refreshRates: 'rates:refresh',
  siteStatus: 'site:status',
});

export const MIN_CONVERTIBLE_PRICE = 1;
export const MAX_CONVERTIBLE_PRICE = 10_000_000_000;
export const MAX_PRICE_TEXT_LENGTH = 500;
export const SCAN_DEBOUNCE_MS = 300;
// Rescan at least this often while a page keeps changing (carousels, marquees).
export const SCAN_MAX_WAIT_MS = 1200;
