import {
  FALLBACK_RATE_ENDPOINT,
  RATE_CACHE_MS,
  RATE_ENDPOINT,
  RATE_FETCH_TIMEOUT_MS,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { normalizeFallbackPayload, normalizeRatesPayload } from '../shared/rates.js';

/**
 * Providers in order: the fallback is only asked when the primary fails.
 *
 * @type {readonly { url: string, normalize: (payload: unknown) => ReturnType<typeof normalizeRatesPayload> }[]}
 */
export const RATE_PROVIDERS = Object.freeze([
  { url: RATE_ENDPOINT, normalize: normalizeRatesPayload },
  { url: FALLBACK_RATE_ENDPOINT, normalize: normalizeFallbackPayload },
]);

/**
 * Rate service with a single-flight refresh, a one-hour cache, a fallback
 * provider and last-known-good semantics when every provider fails.
 *
 * @param {{
 *   storage: { local: { get: (keys: string[]) => Promise<Record<string, any>>, set: (items: Record<string, any>) => Promise<void> } },
 *   fetchImpl?: typeof fetch,
 *   now?: () => number,
 * }} options
 */
export function createRateService(options) {
  const storage = options.storage;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Date.now());
  let inflight = null;
  let inflightForced = false;

  /**
   * @param {{ force?: boolean }} [refreshOptions]
   */
  async function refresh(refreshOptions = {}) {
    const force = refreshOptions.force === true;

    if (inflight) {
      if (!force || inflightForced) return inflight;
      const previous = await inflight;
      if (!previous.cached) return previous;
      return refresh({ force: true });
    }

    inflightForced = force;

    inflight = (async () => {
      const cached = await storage.local.get([
        STORAGE_KEYS.rates,
        STORAGE_KEYS.ratesUpdatedAt,
        STORAGE_KEYS.ratesProviderUpdatedAt,
        STORAGE_KEYS.ratesSource,
      ]);

      const fromCache = {
        cached: true,
        rates: cached[STORAGE_KEYS.rates],
        updatedAt: cached[STORAGE_KEYS.ratesUpdatedAt],
        providerUpdatedAt: cached[STORAGE_KEYS.ratesProviderUpdatedAt],
        source: cached[STORAGE_KEYS.ratesSource],
      };
      const hasCache =
        fromCache.rates &&
        typeof fromCache.rates === 'object' &&
        Object.keys(fromCache.rates).length > 0 &&
        Number.isFinite(fromCache.updatedAt);

      // A negative age means the clock was wrong when the rates were saved.
      const age = now() - fromCache.updatedAt;
      if (!force && hasCache && age >= 0 && age < RATE_CACHE_MS) {
        return { ok: true, ...fromCache };
      }

      try {
        const normalized = await fetchFirstProvider();
        const updatedAt = now();
        await storage.local.set({
          [STORAGE_KEYS.rates]: normalized.rates,
          [STORAGE_KEYS.ratesUpdatedAt]: updatedAt,
          [STORAGE_KEYS.ratesProviderUpdatedAt]: normalized.providerUpdatedAt,
          [STORAGE_KEYS.ratesSource]: normalized.source,
        });

        return {
          ok: true,
          cached: false,
          rates: normalized.rates,
          updatedAt,
          providerUpdatedAt: normalized.providerUpdatedAt,
          source: normalized.source,
        };
      } catch (error) {
        // Keep serving the last known good rates when every provider fails.
        if (hasCache) return { ok: false, ...fromCache, error: errorMessage(error) };
        throw error;
      }
    })()
      .catch((error) => ({ ok: false, cached: false, error: errorMessage(error) }))
      .finally(() => {
        inflight = null;
        inflightForced = false;
      });

    return inflight;
  }

  /** @returns {Promise<ReturnType<typeof normalizeRatesPayload>>} */
  async function fetchFirstProvider() {
    const errors = [];
    for (const provider of RATE_PROVIDERS) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), RATE_FETCH_TIMEOUT_MS);
      try {
        const response = await fetchImpl(provider.url, { signal: controller.signal, cache: 'no-cache' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return provider.normalize(await response.json());
      } catch (error) {
        errors.push(`${new URL(provider.url).host}: ${errorMessage(error)}`);
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error(`Every rate provider failed (${errors.join('; ')})`);
  }

  return { refresh };
}

/** @param {unknown} error */
function errorMessage(error) {
  return error instanceof Error ? error.message : 'Unknown rate refresh failure';
}
