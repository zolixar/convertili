import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  mergeSettings,
  settingsFromStorage,
  settingsToStorage,
} from '../src/shared/settings.js';
import { STORAGE_KEYS } from '../src/shared/constants.js';

test('settingsFromStorage returns safe defaults for empty storage', () => {
  const settings = settingsFromStorage({});
  assert.equal(settings.enabled, true);
  assert.deepEqual(settings.currencies, [...DEFAULT_SETTINGS.currencies]);
  assert.equal('sites' in settings, false);
  assert.equal(settings.displayMode, 'compact');
});

test('settingsFromStorage preserves valid custom values', () => {
  const settings = settingsFromStorage({
    [STORAGE_KEYS.enabled]: false,
    [STORAGE_KEYS.currencies]: ['USD', 'EUR', 'USD'],
    [STORAGE_KEYS.displayMode]: 'full',
  });
  assert.equal(settings.enabled, false);
  assert.deepEqual(settings.currencies, ['USD', 'EUR']);
  assert.equal(settings.displayMode, 'full');
});

test('settingsFromStorage falls back when currencies are empty or invalid', () => {
  const empty = settingsFromStorage({ [STORAGE_KEYS.currencies]: [] });
  assert.deepEqual(empty.currencies, [...DEFAULT_SETTINGS.currencies]);

  const invalid = settingsFromStorage({ [STORAGE_KEYS.currencies]: ['XXX', 'EUR'] });
  assert.deepEqual(invalid.currencies, ['EUR']);

  const retired = settingsFromStorage({
    [STORAGE_KEYS.currencies]: ['XXX'],
    convertili_sites: { trendyol: false, akakce: false, sahibinden: false },
  });
  assert.deepEqual(retired.currencies, ['EUR', 'USD', 'TND']);
  assert.equal('sites' in retired, false);
});

test('settingsFromStorage validates the product-card display mode', () => {
  const invalid = settingsFromStorage({ [STORAGE_KEYS.displayMode]: 'replace' });
  assert.equal(invalid.displayMode, 'compact');

  const full = settingsFromStorage({ [STORAGE_KEYS.displayMode]: 'full' });
  assert.equal(full.displayMode, 'full');
});

test('settingsToStorage emits flat chrome.storage keys', () => {
  const settings = settingsFromStorage({});
  const raw = settingsToStorage(settings);
  assert.equal(raw[STORAGE_KEYS.enabled], true);
  assert.deepEqual(raw[STORAGE_KEYS.currencies], [...settings.currencies]);
  assert.equal('convertili_sites' in raw, false);
  assert.equal(raw[STORAGE_KEYS.displayMode], 'compact');
});

test('mergeSettings updates one field without losing the others', () => {
  const current = settingsFromStorage({});
  const updated = mergeSettings(current, { enabled: false, displayMode: 'full' });
  assert.equal(updated.enabled, false);
  assert.equal(updated.displayMode, 'full');
  assert.deepEqual(updated.currencies, current.currencies);
});
