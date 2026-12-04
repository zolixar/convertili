import {
  CURRENCY_CODES,
  DEFAULT_CURRENCIES,
  DEFAULT_DISPLAY_MODE,
  DISPLAY_MODES,
  SETTINGS_VERSION,
  STORAGE_KEYS,
} from './constants.js';

/** @param {unknown} value */
function isValidCurrency(value) {
  return typeof value === 'string' && CURRENCY_CODES.includes(value);
}

/**
 * Normalize a raw chrome.storage.sync snapshot into a usable settings object.
 * Any missing or invalid value falls back to a safe default.
 *
 * @param {Record<string, unknown>} [raw]
 */
export function settingsFromStorage(raw = {}) {
  const requested = Array.isArray(raw[STORAGE_KEYS.currencies])
    ? raw[STORAGE_KEYS.currencies].filter(isValidCurrency)
    : [];
  const currencies = [...new Set(requested)];

  const displayMode = DISPLAY_MODES.includes(raw[STORAGE_KEYS.displayMode])
    ? raw[STORAGE_KEYS.displayMode]
    : DEFAULT_DISPLAY_MODE;

  return {
    enabled: raw[STORAGE_KEYS.enabled] !== false,
    currencies: currencies.length > 0 ? currencies : [...DEFAULT_CURRENCIES],
    displayMode,
  };
}

/**
 * Convert a normalized settings object into the flat shape stored in
 * chrome.storage.sync.
 *
 * @param {{ enabled: boolean, currencies: string[], displayMode?: string }} settings
 */
export function settingsToStorage(settings) {
  return {
    [STORAGE_KEYS.enabled]: settings.enabled !== false,
    [STORAGE_KEYS.currencies]: [...settings.currencies],
    [STORAGE_KEYS.displayMode]: settings.displayMode ?? DEFAULT_DISPLAY_MODE,
    [STORAGE_KEYS.settingsVersion]: SETTINGS_VERSION,
  };
}

const SETTING_KEYS = [STORAGE_KEYS.enabled, STORAGE_KEYS.currencies, STORAGE_KEYS.displayMode];

/**
 * Apply a chrome.storage.onChanged `sync` payload to the current settings.
 * Returns null when none of the user-facing settings changed.
 *
 * @param {ReturnType<typeof settingsFromStorage>} current
 * @param {Record<string, { newValue?: unknown }>} changes
 */
export function applySettingsChanges(current, changes) {
  if (!SETTING_KEYS.some((key) => key in changes)) return null;
  const raw = settingsToStorage(current);
  for (const [key, change] of Object.entries(changes)) raw[key] = change.newValue;
  return settingsFromStorage(raw);
}
