import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateService } from '../src/background/rate-service.js';
import {
  FALLBACK_RATE_ENDPOINT,
  FALLBACK_RATE_SOURCE,
  RATE_ENDPOINT,
  STORAGE_KEYS,
} from '../src/shared/constants.js';

const NOW = Date.UTC(2026, 10, 4, 12);
const PAYLOAD = {
  result: 'success',
  base_code: 'TRY',
  time_last_update_utc: 'Wed, 04 Nov 2026 00:02:31 +0000',
  rates: { TRY: 1, EUR: 0.017852, USD: 0.019986, TND: 0.060064 },
};

function createStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    local: {
      async get(keys) {
        return Object.fromEntries(
          keys
            .filter((key) => key in data)
            .map((key) => [key, data[key]]),
        );
      },
      async set(items) {
        Object.assign(data, items);
      },
    },
  };
}

function jsonResponse(payload, ok = true, status = 200) {
  return {
    ok,
    status,
    async json() {
      return payload;
    },
  };
}

test('rate service fetches the v6 endpoint and stores TRY-per-unit rates', async () => {
  const storage = createStorage();
  let requestedUrl = '';
  let calls = 0;
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async (url) => {
      calls += 1;
      requestedUrl = url;
      return jsonResponse(PAYLOAD);
    },
  });

  const result = await service.refresh();

  assert.equal(calls, 1);
  assert.equal(requestedUrl, RATE_ENDPOINT);
  assert.equal(RATE_ENDPOINT, 'https://open.er-api.com/v6/latest/TRY');
  assert.equal(result.ok, true);
  assert.equal(result.cached, false);
  assert.ok(Math.abs(result.rates.EUR - 56.016) < 0.01);
  assert.equal(storage.data[STORAGE_KEYS.ratesSource], 'open.er-api.com');
  assert.equal(storage.data[STORAGE_KEYS.ratesUpdatedAt], NOW);
  assert.equal(
    storage.data[STORAGE_KEYS.ratesProviderUpdatedAt],
    Date.parse(PAYLOAD.time_last_update_utc),
  );
});

test('rate service returns the cached value inside the one-hour window', async () => {
  const storage = createStorage();
  let calls = 0;
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(PAYLOAD);
    },
  });

  await service.refresh();
  const second = await service.refresh();

  assert.equal(calls, 1);
  assert.equal(second.ok, true);
  assert.equal(second.cached, true);
  assert.equal(second.rates.EUR, storage.data[STORAGE_KEYS.rates].EUR);
});

test('force refresh bypasses the cache', async () => {
  const storage = createStorage();
  let calls = 0;
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(PAYLOAD);
    },
  });

  await service.refresh();
  await service.refresh({ force: true });

  assert.equal(calls, 2);
});

test('a failed refresh keeps the last-known-good cache', async () => {
  const storage = createStorage({
    [STORAGE_KEYS.rates]: { EUR: 40 },
    [STORAGE_KEYS.ratesUpdatedAt]: NOW - 60_000,
    [STORAGE_KEYS.ratesSource]: 'old',
  });
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });

  const result = await service.refresh({ force: true });

  assert.equal(result.ok, false);
  assert.equal(result.cached, true);
  assert.deepEqual(result.rates, { EUR: 40 });
  assert.deepEqual(storage.data[STORAGE_KEYS.rates], { EUR: 40 });
  assert.match(result.error, /open\.er-api\.com: offline; cdn\.jsdelivr\.net: offline/);
});

test('a failed refresh without cache reports no rates', async () => {
  const storage = createStorage();
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async () => jsonResponse({}, false, 500),
  });

  const result = await service.refresh();

  assert.equal(result.ok, false);
  assert.equal(result.cached, false);
  assert.match(result.error, /HTTP 500/);
});


test('a storage failure resolves with an error instead of rejecting', async () => {
  const service = createRateService({
    storage: {
      local: {
        async get() {
          throw new Error('storage unavailable');
        },
        async set() {},
      },
    },
    now: () => NOW,
    fetchImpl: async () => jsonResponse(PAYLOAD),
  });

  const result = await service.refresh();
  assert.equal(result.ok, false);
  assert.match(result.error, /storage unavailable/);
});

test('concurrent refreshes share one network request', async () => {
  const storage = createStorage();
  let calls = 0;
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });

  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async () => {
      calls += 1;
      await pending;
      return jsonResponse(PAYLOAD);
    },
  });

  const first = service.refresh();
  const second = service.refresh();
  release();

  const [a, b] = await Promise.all([first, second]);
  assert.equal(calls, 1);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
});

test('a force refresh started during an unforced cache hit still fetches fresh rates', async () => {
  let calls = 0;
  let releaseGet;
  const getGate = new Promise((resolve) => {
    releaseGet = resolve;
  });
  const data = {
    [STORAGE_KEYS.rates]: { EUR: 40, USD: 50, TND: 20 },
    [STORAGE_KEYS.ratesUpdatedAt]: NOW - 60_000,
    [STORAGE_KEYS.ratesSource]: 'open.er-api.com',
  };
  const service = createRateService({
    storage: {
      local: {
        async get(keys) {
          await getGate;
          return Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, data[k]]));
        },
        async set(items) {
          Object.assign(data, items);
        },
      },
    },
    now: () => NOW,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(PAYLOAD);
    },
  });

  const unforced = service.refresh({ force: false });
  const forced = service.refresh({ force: true });
  releaseGet();

  const [resUnforced, resForced] = await Promise.all([unforced, forced]);
  assert.equal(resUnforced.cached, true);
  assert.equal(resForced.cached, false);
  assert.equal(calls, 1);
});

const FALLBACK_PAYLOAD = {
  date: '2026-11-04',
  try: { eur: 0.0178, usd: 0.02, tnd: 0.06, gbp: 0.0156, btc: 0.0000003, '1inch': 0.4 },
};

test('the fallback provider is used only when the primary fails', async () => {
  const storage = createStorage();
  const requested = [];
  const service = createRateService({
    storage,
    now: () => NOW,
    fetchImpl: async (url) => {
      requested.push(url);
      return url === RATE_ENDPOINT ? jsonResponse({}, false, 503) : jsonResponse(FALLBACK_PAYLOAD);
    },
  });

  const result = await service.refresh();

  assert.deepEqual(requested, [RATE_ENDPOINT, FALLBACK_RATE_ENDPOINT]);
  assert.equal(result.ok, true);
  assert.equal(result.source, FALLBACK_RATE_SOURCE);
  assert.equal(storage.data[STORAGE_KEYS.ratesSource], FALLBACK_RATE_SOURCE);
  assert.deepEqual(Object.keys(result.rates).sort(), ['EUR', 'GBP', 'TND', 'USD'], 'crypto is dropped');
  assert.ok(Math.abs(result.rates.EUR - 1 / 0.0178) < 1e-9);
  assert.equal(result.providerUpdatedAt, Date.UTC(2026, 10, 4));
});

test('an invalid primary payload also falls back', async () => {
  const requested = [];
  const service = createRateService({
    storage: createStorage(),
    now: () => NOW,
    fetchImpl: async (url) => {
      requested.push(url);
      return jsonResponse(url === RATE_ENDPOINT ? { result: 'error' } : FALLBACK_PAYLOAD);
    },
  });
  assert.equal((await service.refresh()).ok, true);
  assert.equal(requested.length, 2);
});

test('a healthy primary never touches the fallback', async () => {
  const requested = [];
  const service = createRateService({
    storage: createStorage(),
    now: () => NOW,
    fetchImpl: async (url) => {
      requested.push(url);
      return jsonResponse(PAYLOAD);
    },
  });
  await service.refresh();
  assert.deepEqual(requested, [RATE_ENDPOINT]);
});

test('a cache dated in the future is refreshed', async () => {
  // The computer's clock was wrong when the rates were saved.
  const now = 1_700_000_000_000;
  const storage = createStorage({
    [STORAGE_KEYS.rates]: { EUR: 50 },
    [STORAGE_KEYS.ratesUpdatedAt]: now + 30 * 24 * 60 * 60 * 1000,
  });
  let requests = 0;
  const service = createRateService({
    storage,
    now: () => now,
    fetchImpl: async () => {
      requests += 1;
      return { ok: true, json: async () => ({ result: 'success', base_code: 'TRY', rates: { EUR: 0.02 } }) };
    },
  });
  assert.equal((await service.refresh()).cached, false);
  assert.equal(requests, 1);
});
