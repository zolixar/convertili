import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConversions,
  convertAmount,
  crossRate,
  formatAge,
  formatMoney,
  isStale,
  joinConversions,
  normalizeRatesPayload,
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
