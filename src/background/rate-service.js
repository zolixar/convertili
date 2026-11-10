import {
  RATE_CACHE_MS,
  RATE_ENDPOINT,
  RATE_FETCH_TIMEOUT_MS,
  STORAGE_KEYS,
} from '../shared/constants.js';
import { normalizeRatesPayload } from '../shared/rates.js';

/**
 * Rate service with a single-flight refresh, a one-hour cache and
 * last-known-good semantics on failure.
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

      const cachedRates = cached[STORAGE_KEYS.rates];
      const cachedUpdatedAt = cached[STORAGE_KEYS.ratesUpdatedAt];
      const cachedProviderUpdatedAt = cached[STORAGE_KEYS.ratesProviderUpdatedAt];
      const cachedSource = cached[STORAGE_KEYS.ratesSource];
      const hasCache =
        cachedRates &&
        typeof cachedRates === 'object' &&
        Object.keys(cachedRates).length > 0 &&
        Number.isFinite(cachedUpdatedAt);

      if (!force && hasCache && now() - cachedUpdatedAt < RATE_CACHE_MS) {
        return {
          ok: true,
          cached: true,
          rates: cachedRates,
          updatedAt: cachedUpdatedAt,
          providerUpdatedAt: cachedProviderUpdatedAt,
          source: cachedSource,
        };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), RATE_FETCH_TIMEOUT_MS);

      try {
        const response = await fetchImpl(RATE_ENDPOINT, {
          signal: controller.signal,
          cache: 'no-cache',
        });
        if (!response.ok) {
          throw new Error(`Rate provider returned HTTP ${response.status}`);
        }

        const payload = await response.json();
        const normalized = normalizeRatesPayload(payload);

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
        const message =
          error instanceof Error ? error.message : 'Unknown rate refresh failure';

        if (hasCache) {
          return {
            ok: false,
            cached: true,
            rates: cachedRates,
            updatedAt: cachedUpdatedAt,
            providerUpdatedAt: cachedProviderUpdatedAt,
            source: cachedSource,
            error: message,
          };
        }

        return { ok: false, cached: false, error: message };
      } finally {
        clearTimeout(timeout);
      }
    })()
      .catch((error) => ({
        ok: false,
        cached: false,
        error:
          error instanceof Error ? error.message : 'Unknown rate refresh failure',
      }))
      .finally(() => {
        inflight = null;
        inflightForced = false;
      });

    return inflight;
  }

  return { refresh };
}
