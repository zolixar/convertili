/**
 * "Convert “…” with Convertili" in the context menu for selected text. The
 * click grants activeTab for that tab only; the worker computes the result
 * and shows it in an injected panel.
 */

import { CONTEXT_MENU_CONVERT, STORAGE_KEYS } from '../shared/constants.js';
import { createTranslator, detectLocale } from '../shared/i18n.js';
import { RATE_STORAGE_KEYS, ratesFromStorage } from '../shared/rates.js';
import { convertSelection } from '../shared/selection.js';
import { settingsFromStorage } from '../shared/settings.js';

/**
 * @param {{
 *   api: Pick<typeof chrome, 'contextMenus'|'scripting'|'storage'>,
 *   ensureRates: () => Promise<unknown>,
 * }} options
 */
export function createContextMenu({ api, ensureRates }) {
  const translator = () => createTranslator(detectLocale());

  /** (Re)create the menu item; Chrome keeps it across browser restarts. */
  function install() {
    api.contextMenus.removeAll(() => {
      api.contextMenus.create({
        id: CONTEXT_MENU_CONVERT,
        title: translator().t('context.convert'),
        contexts: ['selection'],
      });
    });
  }

  /**
   * @param {chrome.contextMenus.OnClickData} info
   * @param {chrome.tabs.Tab|undefined} tab
   */
  async function onClicked(info, tab) {
    if (info.menuItemId !== CONTEXT_MENU_CONVERT || typeof tab?.id !== 'number') return;
    const { t, locale } = translator();
    await ensureRates();
    const [sync, local] = await Promise.all([
      api.storage.sync.get(Object.values(STORAGE_KEYS)),
      api.storage.local.get([...RATE_STORAGE_KEYS]),
    ]);
    const settings = settingsFromStorage(sync);
    const result = convertSelection(info.selectionText, {
      rates: ratesFromStorage(local).rates,
      currencies: settings.currencies,
      feePercent: settings.feePercent,
      locale,
      t,
    });

    const target = { tabId: tab.id, frameIds: typeof info.frameId === 'number' ? [info.frameId] : undefined };
    try {
      await api.scripting.insertCSS({ target, files: ['styles.css'] });
      await api.scripting.executeScript({ target, files: ['selection.js'] });
      await api.scripting.executeScript({
        target,
        func: (payload) => globalThis.__convertiliShowSelection?.(payload),
        args: [{ ...result, accent: settings.accent }],
      });
    } catch {
      // Expected on Chrome pages and the Web Store, which cannot be scripted.
      // Don't log a warning: Chrome lists those as extension errors.
    }
    return result;
  }

  return { install, onClicked };
}
