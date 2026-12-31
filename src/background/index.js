import {
  COMMAND_TOGGLE,
  LEGACY_SYNC_KEYS,
  MESSAGES,
  RATE_ALARM,
  RATE_ALARM_PERIOD_MINUTES,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { settingsFromStorage, settingsToStorage } from '../shared/settings.js';
import { createContextMenu } from './context-menu.js';
import { createRateService } from './rate-service.js';
import { createSiteAccess } from './site-access.js';

// Toolbar badge shown briefly after the keyboard toggle; the word says which.
// These mirror the light --cv-signal and --cv-ink-muted design tokens;
// chrome.action cannot read CSS, and picks white text for them by itself.
const BADGE = Object.freeze({
  on: { text: 'ON', color: '#1f2025' },
  off: { text: 'OFF', color: '#5b5e66' },
  durationMs: 2000,
});

const rateService = createRateService({
  storage: chrome.storage,
  fetchImpl: fetch,
});

const siteAccess = createSiteAccess(chrome);
const contextMenu = createContextMenu({
  api: chrome,
  ensureRates: () => rateService.refresh({ force: false }),
});

chrome.runtime.onInstalled.addListener((details) => {
  const isInstall = details.reason === 'install';
  contextMenu.install();
  if (isInstall) void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  // After an update, open "Always convert" tabs still run the old script.
  void initialise(isInstall).then((origins) => siteAccess.convertOpenTabs(origins));
});

chrome.runtime.onStartup.addListener(() => {
  void initialise(false);
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RATE_ALARM) void rateService.refresh({ force: false });
});

// "Always convert" sites are optional host permissions granted from the popup.
chrome.permissions.onAdded.addListener(({ origins = [] }) => {
  void syncAlwaysSites().then(() => siteAccess.convertOpenTabs(origins));
});

chrome.permissions.onRemoved.addListener(() => {
  void syncAlwaysSites();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  void contextMenu.onClicked(info, tab);
});

chrome.commands.onCommand.addListener((command) => {
  if (command === COMMAND_TOGGLE) void toggleEnabled();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const type = message?.type;
  if (type !== MESSAGES.refreshRates && type !== MESSAGES.ensureRates) return false;
  // refresh() never rejects; it reports failures as { ok: false }.
  void rateService.refresh({ force: type === MESSAGES.refreshRates }).then(sendResponse);
  return true;
});

ensureAlarm();

/**
 * @param {boolean} isInstall
 * @returns {Promise<string[]>} the "Always convert" origins
 */
async function initialise(isInstall) {
  await ensureDefaults();
  ensureAlarm();
  const origins = await syncAlwaysSites();
  await rateService.refresh({ force: isInstall });
  return origins;
}

/** Write normalized settings and drop keys from older schemas. */
async function ensureDefaults() {
  try {
    const stored = await chrome.storage.sync.get(Object.values(STORAGE_KEYS));
    const normalized = settingsToStorage(settingsFromStorage(stored));
    const changes = Object.fromEntries(
      Object.entries(normalized).filter(
        ([key, value]) => JSON.stringify(stored[key]) !== JSON.stringify(value),
      ),
    );
    if (Object.keys(changes).length > 0) await chrome.storage.sync.set(changes);
    await chrome.storage.sync.remove([...LEGACY_SYNC_KEYS]);
  } catch (error) {
    console.warn('Convertili: could not initialise settings', error);
  }
}

async function syncAlwaysSites() {
  try {
    return await siteAccess.sync();
  } catch (error) {
    console.warn('Convertili: could not update always-convert sites', error);
    return [];
  }
}

function ensureAlarm() {
  try {
    chrome.alarms.get(RATE_ALARM, (alarm) => {
      if (alarm?.periodInMinutes !== RATE_ALARM_PERIOD_MINUTES) {
        chrome.alarms.create(RATE_ALARM, { periodInMinutes: RATE_ALARM_PERIOD_MINUTES });
      }
    });
  } catch (error) {
    console.warn('Convertili: could not create rate alarm', error);
  }
}

async function toggleEnabled() {
  try {
    const settings = settingsFromStorage(
      await chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
    );
    const enabled = !settings.enabled;
    await chrome.storage.sync.set(settingsToStorage({ ...settings, enabled }));
    showBadge(enabled ? BADGE.on : BADGE.off);
  } catch (error) {
    console.warn('Convertili: could not toggle conversion', error);
  }
}

/** @param {{ text: string, color: string }} badge */
function showBadge({ text, color }) {
  try {
    chrome.action.setBadgeText({ text });
    chrome.action.setBadgeBackgroundColor({ color });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), BADGE.durationMs);
  } catch {
    // The badge is best-effort.
  }
}
