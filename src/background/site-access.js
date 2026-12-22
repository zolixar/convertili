/**
 * "Always convert" sites. The user grants Convertili optional host access to
 * one site from the popup; for every granted origin the service worker keeps
 * the generic content script registered, so that site converts on every
 * visit without a click. Granted permissions are the only record: removing
 * the permission (popup or chrome://extensions) stops the conversion.
 */

import { rememberedOrigins } from '../shared/sites.js';

export const GENERIC_SCRIPT_ID = 'convertili-generic';
const GENERIC_FILES = Object.freeze({ js: ['generic.js'], css: ['styles.css'] });

/**
 * @param {Pick<typeof chrome, 'permissions'|'runtime'|'scripting'|'tabs'>} api
 */
export function createSiteAccess(api) {
  const manifest = api.runtime.getManifest();
  /** @type {Promise<unknown>} the last sync, whatever its outcome */
  let lastSync = Promise.resolve();

  /** @returns {Promise<string[]>} origin patterns the user chose to always convert */
  async function alwaysOrigins() {
    const { origins = [] } = await api.permissions.getAll();
    return rememberedOrigins(origins, manifest);
  }

  /**
   * Register, update or remove the generic script to match the granted
   * origins. Install, startup and permission events can overlap, and
   * registering the same id twice is an error, so syncs run one at a time.
   *
   * @returns {Promise<string[]>}
   */
  function sync() {
    const current = lastSync.then(syncNow);
    lastSync = current.catch(() => {});
    return current;
  }

  async function syncNow() {
    const matches = await alwaysOrigins();
    const existing = await api.scripting.getRegisteredContentScripts({ ids: [GENERIC_SCRIPT_ID] });
    if (matches.length === 0) {
      if (existing.length > 0) await api.scripting.unregisterContentScripts({ ids: [GENERIC_SCRIPT_ID] });
      return matches;
    }
    /** @type {chrome.scripting.RegisteredContentScript} */
    const script = {
      id: GENERIC_SCRIPT_ID,
      matches,
      ...GENERIC_FILES,
      runAt: 'document_idle',
      persistAcrossSessions: true,
    };
    if (existing.length > 0) await api.scripting.updateContentScripts([script]);
    else await api.scripting.registerContentScripts([script]);
    return matches;
  }

  /**
   * Convert tabs already open on newly granted origins, so the user doesn't
   * have to reload. The generic bundle ignores a second injection.
   *
   * @param {string[]} origins
   */
  async function convertOpenTabs(origins) {
    for (const origin of rememberedOrigins(origins, manifest)) {
      const tabs = await api.tabs.query({ url: origin });
      for (const tab of tabs) {
        if (typeof tab.id !== 'number') continue;
        const target = { tabId: tab.id };
        try {
          await api.scripting.insertCSS({ target, files: GENERIC_FILES.css });
          await api.scripting.executeScript({ target, files: GENERIC_FILES.js });
        } catch {
          // The tab may have navigated or be a page Chrome protects.
        }
      }
    }
  }

  return { alwaysOrigins, sync, convertOpenTabs };
}
