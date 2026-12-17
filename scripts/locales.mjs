/**
 * Generate Chrome `_locales/<lang>/messages.json` files from the extension's
 * own dictionaries (src/shared/locales), so manifest strings and UI strings
 * share one source and one parity test.
 */

// Dictionary key -> Chrome message name used as __MSG_<name>__ in manifest.json.
export const MANIFEST_MESSAGES = Object.freeze({
  'manifest.name': 'extName',
  'manifest.description': 'extDescription',
  'manifest.actionTitle': 'actionTitle',
  'manifest.toggleCommand': 'toggleCommand',
});

// Chrome Web Store limits.
const LIMITS = Object.freeze({ extName: 75, extDescription: 132 });

/**
 * @param {Record<string, Record<string, string>>} dictionaries by locale code
 * @returns {Record<string, Record<string, { message: string }>>} messages by locale code
 */
export function chromeMessages(dictionaries) {
  /** @type {Record<string, Record<string, { message: string }>>} */
  const result = {};
  for (const [locale, dictionary] of Object.entries(dictionaries)) {
    result[locale] = {};
    for (const [key, name] of Object.entries(MANIFEST_MESSAGES)) {
      const message = dictionary[key];
      if (typeof message !== 'string' || message.length === 0) {
        throw new Error(`Locale "${locale}" is missing ${key}`);
      }
      const limit = LIMITS[name];
      if (limit && message.length > limit) {
        throw new Error(`${locale} ${key} is ${message.length} characters; Chrome allows ${limit}`);
      }
      result[locale][name] = { message };
    }
  }
  return result;
}
