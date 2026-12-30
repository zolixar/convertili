import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEYS } from '../src/shared/constants.js';
import {
  applyRateChanges,
  buildConversions,
  convertAmount,
  crossRate,
  formatAge,
  formatMoney,
  isStale,
  joinConversions,
  normalizeRatesPayload,
  ratesFromStorage,
  ratesPublishedAt,
  tryPerUnit,
} from '../src/shared/rates.js';

const v6Payload = {
  result: 'success',
  base_code: 'TRY',
  time_last_update_utc: 'Wed, 04 Nov 2026 00:02:31 +0000',
  rates: {
    TRY: 1,
    EUR: 0.017852,
    USD: 0.019986,
    TND: 0.060064,
    XXX: 0.0152,
  },
};

test('normalizeRatesPayload converts v6 per-TRY rates to TRY per unit', () => {
  const normalized = normalizeRatesPayload(v6Payload);
  assert.equal(normalized.source, 'open.er-api.com');
  assert.equal(normalized.providerUpdatedAt, Date.parse(v6Payload.time_last_update_utc));
  assert.ok(Math.abs(normalized.rates.EUR - 56.016) < 0.01);
  assert.ok(Math.abs(normalized.rates.USD - 50.035) < 0.01);
  assert.ok(Math.abs(normalized.rates.TND - 16.649) < 0.01);
  assert.deepEqual(Object.keys(normalized.rates), ['EUR', 'USD', 'TND']);
});

test('normalizeRatesPayload rejects unsuccessful and malformed payloads', () => {
  assert.throws(() => normalizeRatesPayload({ result: 'error' }));
  assert.throws(() => normalizeRatesPayload({ result: 'success', base_code: 'USD', rates: {} }));
  assert.throws(() => normalizeRatesPayload({ result: 'success', base_code: 'TRY' }));
  assert.throws(() =>
    normalizeRatesPayload({ result: 'success', base_code: 'TRY', rates: { EUR: 0 } }),
  );
});

test('convertAmount and tryPerUnit handle invalid rates', () => {
  const rates = { EUR: 56, USD: 50, TND: 16.64 };
  assert.equal(convertAmount(1120, rates, 'EUR'), 20);
  assert.equal(convertAmount(1120, rates, 'NOPE'), null);
  assert.equal(convertAmount(Number.NaN, rates, 'EUR'), null);
  assert.equal(tryPerUnit({ EUR: -1 }, 'EUR'), null);
  assert.equal(tryPerUnit(undefined, 'EUR'), null);
  assert.equal(tryPerUnit({ XXX: 20 }, 'XXX'), null);
});

test('crossRate returns one unit of from in to', () => {
  const rates = { EUR: 56, USD: 50, TND: 16.64 };
  assert.ok(Math.abs(crossRate(rates, 'EUR', 'TND') - 3.3654) < 0.0001);
  assert.ok(Math.abs(crossRate(rates, 'USD', 'TND') - 3.0048) < 0.0001);
  assert.equal(crossRate(rates, 'EUR', 'NOPE'), null);
});

test('isStale uses the 24 hour threshold', () => {
  const now = Date.UTC(2026, 10, 4, 12);
  assert.equal(isStale(now - 23 * 60 * 60 * 1000, now), false);
  assert.equal(isStale(now - 25 * 60 * 60 * 1000, now), true);
  assert.equal(isStale(undefined, now), true);
});

test('formatting helpers produce stable two-decimal output', () => {
  assert.equal(formatMoney(1234.5, 'en-US'), '1,234.50');
  assert.equal(formatMoney(16.6, 'en-US'), '16.60');
  assert.equal(formatMoney(null, 'en-US'), '—');
  assert.equal(formatAge(Date.now(), Date.now(), 'en-US'), 'this minute');
  assert.equal(
    formatAge(Date.now() - 5 * 60_000, Date.now(), 'en-US'),
    '5 minutes ago',
  );
  assert.equal(
    formatAge(Date.now() - 5 * 60_000, Date.now(), 'tr-TR'),
    '5 dakika önce',
  );
});

test('buildConversions skips currencies without a usable rate', () => {
  const conversions = buildConversions(100, { EUR: 50, USD: 0 }, ['EUR', 'USD', 'TND'], 'en-US');
  assert.deepEqual(conversions, [{ code: 'EUR', value: 2, formatted: '2.00' }]);
  assert.equal(
    joinConversions([...conversions, { code: 'TND', formatted: '6.00' }], ' | '),
    '2.00 EUR | 6.00 TND',
  );
});

test('ratesFromStorage normalizes cached rates and drops invalid values', () => {
  assert.deepEqual(ratesFromStorage({}), {
    rates: {}, updatedAt: undefined, providerUpdatedAt: undefined, source: '',
  });
  assert.deepEqual(ratesFromStorage({
    [STORAGE_KEYS.rates]: { EUR: 50 },
    [STORAGE_KEYS.ratesUpdatedAt]: 2000,
    [STORAGE_KEYS.ratesProviderUpdatedAt]: 'yesterday',
    [STORAGE_KEYS.ratesSource]: 'open.er-api.com',
  }), { rates: { EUR: 50 }, updatedAt: 2000, providerUpdatedAt: undefined, source: 'open.er-api.com' });
});

test('applyRateChanges merges rate keys and ignores unrelated changes', () => {
  const current = ratesFromStorage({ [STORAGE_KEYS.rates]: { EUR: 50 }, [STORAGE_KEYS.ratesUpdatedAt]: 1 });
  assert.equal(applyRateChanges(current, { other: { newValue: 1 } }), null);
  const next = applyRateChanges(current, { [STORAGE_KEYS.ratesProviderUpdatedAt]: { newValue: 5 } });
  assert.deepEqual(next, { rates: { EUR: 50 }, updatedAt: 1, providerUpdatedAt: 5, source: '' });
});

test('ratesPublishedAt prefers the provider timestamp and falls back to fetch time', () => {
  assert.equal(ratesPublishedAt({ rates: {}, updatedAt: 10, providerUpdatedAt: 5, source: '' }), 5);
  assert.equal(ratesPublishedAt({ rates: {}, updatedAt: 10, source: '' }), 10);
});

test('isStale accepts a custom maximum age', () => {
  const now = Date.UTC(2026, 10, 4);
  const hours = (count) => count * 60 * 60 * 1000;
  assert.equal(isStale(now - hours(30), now), true);
  assert.equal(isStale(now - hours(30), now, hours(48)), false);
});

test('normalizeRatesPayload keeps every real currency the provider returns', () => {
  const normalized = normalizeRatesPayload({
    ...v6Payload,
    rates: { ...v6Payload.rates, GBP: 0.0156, JPY: 3.2, BTC: 0.0000003, xau: 1 },
  });
  assert.deepEqual(Object.keys(normalized.rates).sort(), ['EUR', 'GBP', 'JPY', 'TND', 'USD']);
  assert.equal(tryPerUnit(normalized.rates, 'GBP'), normalized.rates.GBP);
  assert.equal(tryPerUnit(normalized.rates, 'TRY'), null);
});

test('a card fee raises every conversion by its percentage', () => {
  const [eur] = buildConversions(1000, { EUR: 50 }, ['EUR'], 'en-US', 2.5);
  assert.equal(eur.formatted, '20.50');
  assert.equal(convertAmount(1000, { EUR: 50 }, 'EUR', -5), 20, 'negative fees are ignored');
});

test('normalizeFallbackPayload reads lower-case per-TRY rates and the publish date', async () => {
  const { normalizeFallbackPayload } = await import('../src/shared/rates.js');
  const normalized = normalizeFallbackPayload({ date: '2026-12-16', try: { eur: 0.02, tnd: 0.0625, ada: 0.16 } });
  assert.deepEqual(normalized.rates, { EUR: 50, TND: 16 });
  assert.equal(normalized.providerUpdatedAt, Date.UTC(2026, 11, 16));
  assert.throws(() => normalizeFallbackPayload({ date: '2026-12-16' }), /no TRY rates/);
  assert.throws(() => normalizeFallbackPayload({ try: { btc: 1 } }), /no usable rates/);
});

test('currencies without minor units are shown without decimals', () => {
  const formatted = buildConversions(1000, { JPY: 0.35, KRW: 0.035, EUR: 50, TND: 16 }, ['JPY', 'KRW', 'EUR', 'TND'], 'en-US')
    .map((item) => item.formatted);
  assert.deepEqual(formatted, ['2,857', '28,571', '20.00', '62.50']);
});
