import {
  CURRENCY_CODES,
  DEFAULT_CURRENCIES,
  DEFAULT_DISPLAY_MODE,
  DISPLAY_MODES,
  SETTINGS_VERSION,
  STORAGE_KEYS,
} from './constants.js';

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  currencies: Object.freeze([...DEFAULT_CURRENCIES]),
  displayMode: DEFAULT_DISPLAY_MODE,
});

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
    version: SETTINGS_VERSION,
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

/**
 * Merge a partial settings change into the current settings.
 *
 * @param {ReturnType<typeof settingsFromStorage>} current
 * @param {Partial<ReturnType<typeof settingsFromStorage>>} patch
 */
export function mergeSettings(current, patch = {}) {
  const raw = settingsToStorage(current);
  raw[STORAGE_KEYS.enabled] =
    typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled;
  raw[STORAGE_KEYS.currencies] = patch.currencies ?? current.currencies;
  raw[STORAGE_KEYS.displayMode] = patch.displayMode ?? current.displayMode;
  return settingsFromStorage(raw);
}
