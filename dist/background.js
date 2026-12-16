(() => {
  // src/shared/constants.js
  var STORAGE_KEYS = Object.freeze({
    enabled: "convertili_enabled",
    currencies: "convertili_currencies",
    displayMode: "convertili_display_mode",
    settingsVersion: "convertili_settings_version",
    rates: "convertili_rates",
    ratesUpdatedAt: "convertili_rates_updated_at",
    ratesProviderUpdatedAt: "convertili_rates_provider_updated_at",
    ratesSource: "convertili_rates_source"
  });
  var LEGACY_SYNC_KEYS = Object.freeze(["convertili_sites"]);
  var SETTINGS_VERSION = 4;
  var DISPLAY_MODES = Object.freeze(["compact", "full"]);
  var DEFAULT_DISPLAY_MODE = "compact";
  var RATE_CACHE_MS = 60 * 60 * 1e3;
  var RATE_STALE_MS = 24 * 60 * 60 * 1e3;
  var RATE_ALARM = "convertili-rates";
  var RATE_ALARM_PERIOD_MINUTES = 15;
  var RATE_ENDPOINT = "https://open.er-api.com/v6/latest/TRY";
  var RATE_SOURCE = "open.er-api.com";
  var RATE_FETCH_TIMEOUT_MS = 1e4;
  var CURRENCY_CODES = Object.freeze(["EUR", "USD", "TND"]);
  var DEFAULT_CURRENCIES = CURRENCY_CODES;
  var CURRENCY_SYMBOLS = Object.freeze({ EUR: "€", USD: "$", TND: "DT" });
  var CROSS_RATES = Object.freeze([["EUR", "TND"], ["USD", "TND"]]);
  var SITES = Object.freeze([
    { id: "trendyol", name: "Trendyol", hostname: "trendyol.com" },
    { id: "akakce", name: "Akakce", hostname: "akakce.com" },
    { id: "sahibinden", name: "Sahibinden", hostname: "sahibinden.com" }
  ]);
  var COMMAND_TOGGLE = "toggle-conversion";
  var MESSAGES = Object.freeze({
    ensureRates: "rates:ensure",
    refreshRates: "rates:refresh",
    siteStatus: "site:status"
  });

  // src/shared/settings.js
  function isValidCurrency(value) {
    return typeof value === "string" && CURRENCY_CODES.includes(value);
  }
  function settingsFromStorage(raw = {}) {
    const requested = Array.isArray(raw[STORAGE_KEYS.currencies]) ? raw[STORAGE_KEYS.currencies].filter(isValidCurrency) : [];
    const currencies = [...new Set(requested)];
    const displayMode = DISPLAY_MODES.includes(raw[STORAGE_KEYS.displayMode]) ? raw[STORAGE_KEYS.displayMode] : DEFAULT_DISPLAY_MODE;
    return {
      enabled: raw[STORAGE_KEYS.enabled] !== false,
      currencies: currencies.length > 0 ? currencies : [...DEFAULT_CURRENCIES],
      displayMode
    };
  }
  function settingsToStorage(settings) {
    return {
      [STORAGE_KEYS.enabled]: settings.enabled !== false,
      [STORAGE_KEYS.currencies]: [...settings.currencies],
      [STORAGE_KEYS.displayMode]: settings.displayMode ?? DEFAULT_DISPLAY_MODE,
      [STORAGE_KEYS.settingsVersion]: SETTINGS_VERSION
    };
  }
  var SETTING_KEYS = [STORAGE_KEYS.enabled, STORAGE_KEYS.currencies, STORAGE_KEYS.displayMode];

  // src/shared/rates.js
  function normalizeRatesPayload(payload) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid rate response");
    }
    const data = (
      /** @type {Record<string, any>} */
      payload
    );
    if (data.result !== "success") {
      throw new Error(`Rate provider returned "${data.result ?? "unknown"}"`);
    }
    if (data.base_code !== "TRY" && data.base !== "TRY") {
      throw new Error("Rate provider returned an unexpected base currency");
    }
    if (!data.rates || typeof data.rates !== "object") {
      throw new Error("Rate response has no rates");
    }
    const rates = {};
    for (const code of CURRENCY_CODES) {
      const parsed = Number(data.rates[code]);
      if (Number.isFinite(parsed) && parsed > 0) {
        rates[code] = 1 / parsed;
      }
    }
    if (Object.keys(rates).length === 0) {
      throw new Error("Rate response contained no usable rates");
    }
    const parsedTimestamp = Date.parse(
      typeof data.time_last_update_utc === "string" ? data.time_last_update_utc : ""
    );
    const providerUpdatedAt = Number.isFinite(parsedTimestamp) ? parsedTimestamp : Date.now();
    return { rates, providerUpdatedAt, source: RATE_SOURCE };
  }

  // src/background/rate-service.js
  function createRateService(options) {
    const storage = options.storage;
    const fetchImpl = options.fetchImpl ?? fetch;
    const now = options.now ?? (() => Date.now());
    let inflight = null;
    let inflightForced = false;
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
          STORAGE_KEYS.ratesSource
        ]);
        const fromCache = {
          cached: true,
          rates: cached[STORAGE_KEYS.rates],
          updatedAt: cached[STORAGE_KEYS.ratesUpdatedAt],
          providerUpdatedAt: cached[STORAGE_KEYS.ratesProviderUpdatedAt],
          source: cached[STORAGE_KEYS.ratesSource]
        };
        const hasCache = fromCache.rates && typeof fromCache.rates === "object" && Object.keys(fromCache.rates).length > 0 && Number.isFinite(fromCache.updatedAt);
        if (!force && hasCache && now() - fromCache.updatedAt < RATE_CACHE_MS) {
          return { ok: true, ...fromCache };
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), RATE_FETCH_TIMEOUT_MS);
        try {
          const response = await fetchImpl(RATE_ENDPOINT, {
            signal: controller.signal,
            cache: "no-cache"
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
            [STORAGE_KEYS.ratesSource]: normalized.source
          });
          return {
            ok: true,
            cached: false,
            rates: normalized.rates,
            updatedAt,
            providerUpdatedAt: normalized.providerUpdatedAt,
            source: normalized.source
          };
        } catch (error) {
          if (hasCache) return { ok: false, ...fromCache, error: errorMessage(error) };
          throw error;
        } finally {
          clearTimeout(timeout);
        }
      })().catch((error) => ({ ok: false, cached: false, error: errorMessage(error) })).finally(() => {
        inflight = null;
        inflightForced = false;
      });
      return inflight;
    }
    return { refresh };
  }
  function errorMessage(error) {
    return error instanceof Error ? error.message : "Unknown rate refresh failure";
  }

  // src/background/index.js
  var BADGE = Object.freeze({
    on: { text: "ON", color: "#15803d" },
    off: { text: "OFF", color: "#b91c1c" },
    durationMs: 2e3
  });
  var rateService = createRateService({
    storage: chrome.storage,
    fetchImpl: fetch
  });
  chrome.runtime.onInstalled.addListener((details) => {
    void initialise(details.reason === "install");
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
    void rateService.refresh({ force: type === MESSAGES.refreshRates }).then(sendResponse);
    return true;
  });
  ensureAlarm();
  async function initialise(isInstall) {
    await ensureDefaults();
    ensureAlarm();
    await rateService.refresh({ force: isInstall });
  }
  async function ensureDefaults() {
    try {
      const stored = await chrome.storage.sync.get(Object.values(STORAGE_KEYS));
      const normalized = settingsToStorage(settingsFromStorage(stored));
      const changes = Object.fromEntries(
        Object.entries(normalized).filter(
          ([key, value]) => JSON.stringify(stored[key]) !== JSON.stringify(value)
        )
      );
      if (Object.keys(changes).length > 0) await chrome.storage.sync.set(changes);
      await chrome.storage.sync.remove([...LEGACY_SYNC_KEYS]);
    } catch (error) {
      console.warn("Convertili: could not initialise settings", error);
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
      console.warn("Convertili: could not create rate alarm", error);
    }
  }
  async function toggleEnabled() {
    try {
      const settings = settingsFromStorage(
        await chrome.storage.sync.get(Object.values(STORAGE_KEYS))
      );
      const enabled = !settings.enabled;
      await chrome.storage.sync.set(settingsToStorage({ ...settings, enabled }));
      showBadge(enabled ? BADGE.on : BADGE.off);
    } catch (error) {
      console.warn("Convertili: could not toggle conversion", error);
    }
  }
  function showBadge({ text, color }) {
    try {
      chrome.action.setBadgeText({ text });
      chrome.action.setBadgeBackgroundColor({ color });
      setTimeout(() => chrome.action.setBadgeText({ text: "" }), BADGE.durationMs);
    } catch {
    }
  }
})();
