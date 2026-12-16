import {
  COMMAND_TOGGLE,
  LEGACY_SYNC_KEYS,
  MESSAGES,
  RATE_ALARM,
  RATE_ALARM_PERIOD_MINUTES,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { settingsFromStorage, settingsToStorage } from '../shared/settings.js';
import { createRateService } from './rate-service.js';

// Toolbar badge shown briefly after the keyboard toggle. These mirror the
// --cv-green-700 / --cv-red-700 design tokens; chrome.action cannot read CSS.
const BADGE = Object.freeze({
  on: { text: 'ON', color: '#15803d' },
  off: { text: 'OFF', color: '#b91c1c' },
  durationMs: 2000,
});

const rateService = createRateService({
  storage: chrome.storage,
  fetchImpl: fetch,
});

chrome.runtime.onInstalled.addListener((details) => {
  void initialise(details.reason === 'install');
});

chrome.runtime.onStartup.addListener(() => {
  void initialise(false);
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RATE_ALARM) void rateService.refresh({ force: false });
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

async function initialise(isInstall) {
  await ensureDefaults();
  ensureAlarm();
  await rateService.refresh({ force: isInstall });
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
