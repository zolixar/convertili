import {
  ACCENTS,
  DEFAULT_ACCENT,
  DEFAULT_CURRENCIES,
  DEFAULT_DISPLAY_MODE,
  DISPLAY_MODES,
  MAX_CURRENCIES,
  MAX_FEE_PERCENT,
  SETTINGS_VERSION,
  STORAGE_KEYS,
} from './constants.js';
import { isCurrencyCode } from './currencies.js';

/**
 * @typedef {'compact'|'full'} DisplayMode
 * @typedef {{
 *   enabled: boolean,
 *   currencies: string[],
 *   displayMode: DisplayMode,
 *   feePercent: number,
 *   accent: string,
 * }} Settings
 */

/**
 * A card fee between 0 and MAX_FEE_PERCENT, to one decimal.
 *
 * @param {unknown} value
 */
export function normalizeFeePercent(value) {
  const number = typeof value === 'string' ? Number(value.replace(',', '.')) : Number(value);
  if (!Number.isFinite(number) || number <= 0) return 0;
  return Math.round(Math.min(number, MAX_FEE_PERCENT) * 10) / 10;
}

/**
 * Normalize a raw chrome.storage.sync snapshot into a usable settings object.
 * Any missing or invalid value falls back to a safe default.
 *
 * @param {Record<string, unknown>} [raw]
 * @returns {Settings}
 */
export function settingsFromStorage(raw = {}) {
  const storedCurrencies = raw[STORAGE_KEYS.currencies];
  const requested = Array.isArray(storedCurrencies) ? storedCurrencies.filter(isCurrencyCode) : [];
  const currencies = [...new Set(requested)].slice(0, MAX_CURRENCIES);

  const storedMode = raw[STORAGE_KEYS.displayMode];
  const displayMode = /** @type {DisplayMode} */ (
    typeof storedMode === 'string' && DISPLAY_MODES.includes(storedMode)
      ? storedMode
      : DEFAULT_DISPLAY_MODE
  );

  const storedAccent = raw[STORAGE_KEYS.accent];
  const accent = typeof storedAccent === 'string' && ACCENTS.includes(storedAccent)
    ? storedAccent
    : DEFAULT_ACCENT;

  return {
    enabled: raw[STORAGE_KEYS.enabled] !== false,
    currencies: currencies.length > 0 ? currencies : [...DEFAULT_CURRENCIES],
    displayMode,
    feePercent: normalizeFeePercent(raw[STORAGE_KEYS.feePercent]),
    accent,
  };
}

/**
 * Convert a normalized settings object into the flat shape stored in
 * chrome.storage.sync.
 *
 * @param {Settings} settings
 * @returns {Record<string, unknown>}
 */
export function settingsToStorage(settings) {
  return {
    [STORAGE_KEYS.enabled]: settings.enabled !== false,
    [STORAGE_KEYS.currencies]: [...settings.currencies],
    [STORAGE_KEYS.displayMode]: settings.displayMode ?? DEFAULT_DISPLAY_MODE,
    [STORAGE_KEYS.feePercent]: normalizeFeePercent(settings.feePercent),
    [STORAGE_KEYS.accent]: settings.accent ?? DEFAULT_ACCENT,
    [STORAGE_KEYS.settingsVersion]: SETTINGS_VERSION,
  };
}

const SETTING_KEYS = [
  STORAGE_KEYS.enabled,
  STORAGE_KEYS.currencies,
  STORAGE_KEYS.displayMode,
  STORAGE_KEYS.feePercent,
  STORAGE_KEYS.accent,
];

/**
 * Apply a chrome.storage.onChanged `sync` payload to the current settings.
 * Returns null when none of the user-facing settings changed.
 *
 * @param {Settings} current
 * @param {Record<string, { newValue?: unknown }>} changes
 * @returns {Settings|null}
 */
export function applySettingsChanges(current, changes) {
  if (!SETTING_KEYS.some((key) => key in changes)) return null;
  const raw = settingsToStorage(current);
  for (const [key, change] of Object.entries(changes)) raw[key] = change.newValue;
  return settingsFromStorage(raw);
}
