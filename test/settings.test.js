import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySettingsChanges,
  settingsFromStorage,
  settingsToStorage,
} from '../src/shared/settings.js';
import { DEFAULT_CURRENCIES, STORAGE_KEYS } from '../src/shared/constants.js';

test('settingsFromStorage returns safe defaults for empty storage', () => {
  const settings = settingsFromStorage({});
  assert.equal(settings.enabled, true);
  assert.deepEqual(settings.currencies, [...DEFAULT_CURRENCIES]);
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
  assert.deepEqual(empty.currencies, [...DEFAULT_CURRENCIES]);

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

test('applySettingsChanges updates changed fields without losing the others', () => {
  const current = settingsFromStorage({});
  const updated = applySettingsChanges(current, {
    [STORAGE_KEYS.enabled]: { newValue: false },
    [STORAGE_KEYS.displayMode]: { newValue: 'full' },
  });
  assert.equal(updated.enabled, false);
  assert.equal(updated.displayMode, 'full');
  assert.deepEqual(updated.currencies, current.currencies);
});

test('applySettingsChanges ignores unrelated sync keys', () => {
  const current = settingsFromStorage({});
  assert.equal(applySettingsChanges(current, { other_key: { newValue: 1 } }), null);
});

test('any real ISO currency can be selected, up to six, never TRY or placeholders', async () => {
  const { MAX_CURRENCIES } = await import('../src/shared/constants.js');
  const settings = settingsFromStorage({
    [STORAGE_KEYS.currencies]: ['GBP', 'TRY', 'XXX', 'XTS', 'eur', 'JPY', 'GBP', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN'],
  });
  assert.deepEqual(settings.currencies, ['GBP', 'JPY', 'CHF', 'SEK', 'NOK', 'DKK']);
  assert.equal(settings.currencies.length, MAX_CURRENCIES);
});

test('the card fee is a number from 0 to 10, to one decimal', async () => {
  const { normalizeFeePercent } = await import('../src/shared/settings.js');
  assert.equal(settingsFromStorage({}).feePercent, 0);
  assert.equal(settingsFromStorage({ [STORAGE_KEYS.feePercent]: 2.54 }).feePercent, 2.5);
  assert.equal(normalizeFeePercent('1,75'), 1.8);
  assert.equal(normalizeFeePercent(-3), 0);
  assert.equal(normalizeFeePercent(99), 10);
  assert.equal(normalizeFeePercent('abc'), 0);
  assert.equal(settingsToStorage({ ...settingsFromStorage({}), feePercent: 3 })[STORAGE_KEYS.feePercent], 3);
});

test('the accent is one of the offered colours and starts as graphite', () => {
  assert.equal(settingsFromStorage({}).accent, 'graphite');
  assert.equal(settingsFromStorage({ [STORAGE_KEYS.accent]: 'blue' }).accent, 'blue');
  assert.equal(settingsFromStorage({ [STORAGE_KEYS.accent]: 'red' }).accent, 'graphite');
  assert.equal(settingsToStorage(settingsFromStorage({}))[STORAGE_KEYS.accent], 'graphite');
  const changed = applySettingsChanges(settingsFromStorage({}), { [STORAGE_KEYS.accent]: { newValue: 'pink' } });
  assert.equal(changed.accent, 'pink');
  assert.equal(changed.displayMode, 'compact');
});
