import ar from './locales/ar.js';
import en from './locales/en.js';
import fr from './locales/fr.js';
import tr from './locales/tr.js';

export const DICTIONARIES = Object.freeze({ en, tr, fr, ar });
export const SUPPORTED_LOCALES = Object.freeze(Object.keys(DICTIONARIES));
const DEFAULT_LOCALE = 'en';

/**
 * @param {unknown} input
 * @returns {'en'|'tr'|'fr'|'ar'}
 */
export function resolveLocale(input) {
  const code = String(input ?? '')
    .toLowerCase()
    .split(/[-_]/)[0];
  return /** @type {'en'|'tr'|'fr'|'ar'} */ (Object.hasOwn(DICTIONARIES, code) ? code : DEFAULT_LOCALE);
}

/**
 * Use Chrome's UI language when available so the extension follows the
 * browser UI rather than the page's language.
 *
 * @returns {string}
 */
export function detectLocale() {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage) {
      const uiLanguage = chrome.i18n.getUILanguage();
      if (uiLanguage) return uiLanguage;
    }
  } catch {
    // Fall back to navigator.language.
  }

  try {
    return navigator.language || DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

/**
 * Create a translator for a locale. Missing keys fall back to English, then to
 * the key itself so a missing string is visible during development.
 *
 * @param {string} [locale]
 */
export function createTranslator(locale = DEFAULT_LOCALE) {
  const resolved = resolveLocale(locale);
  const dictionary = DICTIONARIES[resolved];

  /**
   * @param {string} key
   * @param {Record<string, string|number>} [variables]
   */
  function t(key, variables = {}) {
    const template = dictionary[key] ?? en[key] ?? key;
    return String(template).replace(/\{(\w+)\}/g, (match, name) =>
      Object.hasOwn(variables, name) ? String(variables[name]) : match,
    );
  }

  return {
    locale: resolved,
    rtl: resolved === 'ar',
    t,
  };
}
