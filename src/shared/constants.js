/**
 * Shared constants for the extension. Keep this module free of browser APIs so
 * it can be imported by the content script, service worker, popup, and tests.
 */

export const STORAGE_KEYS = Object.freeze({
  enabled: 'convertili_enabled',
  currencies: 'convertili_currencies',
  displayMode: 'convertili_display_mode',
  settingsVersion: 'convertili_settings_version',
  rates: 'convertili_rates',
  ratesUpdatedAt: 'convertili_rates_updated_at',
  ratesProviderUpdatedAt: 'convertili_rates_provider_updated_at',
  ratesSource: 'convertili_rates_source',
});

// Sync keys from older settings schemas, removed on upgrade.
export const LEGACY_SYNC_KEYS = Object.freeze(['convertili_sites']);

export const SETTINGS_VERSION = 4;

export const DISPLAY_MODES = Object.freeze(['compact', 'full']);
export const DEFAULT_DISPLAY_MODE = 'compact';

export const RATE_CACHE_MS = 60 * 60 * 1000;
export const RATE_STALE_MS = 24 * 60 * 60 * 1000;
export const RATE_ALARM = 'convertili-rates';
export const RATE_ALARM_PERIOD_MINUTES = 15;
export const RATE_ENDPOINT = 'https://open.er-api.com/v6/latest/TRY';
export const RATE_SOURCE = 'open.er-api.com';
export const RATE_FETCH_TIMEOUT_MS = 10_000;

// Display names are localized via the `currency.<CODE>` i18n keys.
export const CURRENCY_CODES = Object.freeze(['EUR', 'USD', 'TND']);
export const DEFAULT_CURRENCIES = CURRENCY_CODES;
export const CURRENCY_SYMBOLS = Object.freeze({ EUR: '€', USD: '$', TND: 'DT' });
// Reference cross rates shown in the popup, as [from, to] pairs.
export const CROSS_RATES = Object.freeze([['EUR', 'TND'], ['USD', 'TND']]);

export const SITES = Object.freeze([
  { id: 'trendyol', name: 'Trendyol', hostname: 'trendyol.com' },
  { id: 'akakce', name: 'Akakce', hostname: 'akakce.com' },
  { id: 'sahibinden', name: 'Sahibinden', hostname: 'sahibinden.com' },
]);

export const COMMAND_TOGGLE = 'toggle-conversion';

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
