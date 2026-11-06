import {
  COMMAND_TOGGLE,
  RATE_ALARM,
  STORAGE_KEYS,
} from '../shared/constants.js';
import {
  settingsFromStorage,
  settingsToStorage,
} from '../shared/settings.js';
import { createRateService } from './rate-service.js';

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
  if (alarm.name === RATE_ALARM) void refreshRates({ force: false });
});

chrome.commands.onCommand.addListener((command) => {
  if (command === COMMAND_TOGGLE) void toggleEnabled();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'rates:refresh') {
    refreshRates({ force: true })
      .then(sendResponse)
      .catch((error) =>
        sendResponse({ ok: false, error: error?.message ?? 'Rate refresh failed' }),
      );
    return true;
  }

  if (message?.type === 'rates:ensure') {
    refreshRates({ force: false })
      .then(sendResponse)
      .catch((error) =>
        sendResponse({ ok: false, error: error?.message ?? 'Rate refresh failed' }),
      );
    return true;
  }

  if (message?.type === 'ping') {
    sendResponse({ ok: true });
    return false;
  }

  return false;
});

void ensureAlarm();

async function initialise(isInstall) {
  await ensureDefaults();
  ensureAlarm();
  await refreshRates({ force: isInstall });
}

async function ensureDefaults() {
  try {
    const stored = await chrome.storage.sync.get(Object.values(STORAGE_KEYS));
    const defaults = settingsToStorage(settingsFromStorage(stored));
    const changes = {};
    for (const [key, value] of Object.entries(defaults)) {
      if (JSON.stringify(stored[key]) !== JSON.stringify(value)) changes[key] = value;
    }
    if (Object.keys(changes).length > 0) {
      await chrome.storage.sync.set(changes);
    }
    // Retire the old per-site switches when upgrading existing installations.
    await chrome.storage.sync.remove('convertili_sites');
  } catch (error) {
    console.warn('Convertili: could not initialise settings', error);
  }
}

function ensureAlarm() {
  try {
    chrome.alarms.get(RATE_ALARM, (alarm) => {
      if (!alarm || alarm.periodInMinutes !== 15) {
        chrome.alarms.create(RATE_ALARM, { periodInMinutes: 15 });
      }
    });
  } catch (error) {
    console.warn('Convertili: could not create rate alarm', error);
  }
}

function refreshRates(options) {
  return rateService.refresh(options);
}

async function toggleEnabled() {
  try {
    const stored = await chrome.storage.sync.get(Object.values(STORAGE_KEYS));
    const settings = settingsFromStorage(stored);
    const enabled = !settings.enabled;
    await chrome.storage.sync.set(
      settingsToStorage({ ...settings, enabled }),
    );
    showBadge(enabled);
  } catch (error) {
    console.warn('Convertili: could not toggle conversion', error);
  }
}

/**
 * @param {boolean} enabled
 */
function showBadge(enabled) {
  try {
    chrome.action.setBadgeText({ text: enabled ? 'ON' : 'OFF' });
    chrome.action.setBadgeBackgroundColor({
      color: enabled ? '#1f8f4e' : '#b42318',
    });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: '' });
    }, 2000);
  } catch {
    // Badge is best-effort.
  }
}
