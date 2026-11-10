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
  var SETTINGS_VERSION = 4;
  var DISPLAY_MODES = Object.freeze(["compact", "full"]);
  var DEFAULT_DISPLAY_MODE = "compact";
  var RATE_CACHE_MS = 60 * 60 * 1e3;
  var RATE_STALE_MS = 24 * 60 * 60 * 1e3;
  var RATE_ALARM = "convertili-rates";
  var RATE_ENDPOINT = "https://open.er-api.com/v6/latest/TRY";
  var RATE_SOURCE = "open.er-api.com";
  var RATE_FETCH_TIMEOUT_MS = 1e4;
  var CURRENCIES = Object.freeze([
    { code: "EUR", name: "Euro" },
    { code: "USD", name: "US Dollar" },
    { code: "TND", name: "Tunisian Dinar" }
  ]);
  var CURRENCY_CODES = Object.freeze(CURRENCIES.map((currency) => currency.code));
  var DEFAULT_CURRENCIES = Object.freeze(["EUR", "USD", "TND"]);
  var SITES = Object.freeze([
    { id: "trendyol", name: "Trendyol", hostname: "trendyol.com" },
    { id: "akakce", name: "Akakce", hostname: "akakce.com" },
    { id: "sahibinden", name: "Sahibinden", hostname: "sahibinden.com" }
  ]);
  var COMMAND_TOGGLE = "toggle-conversion";

  // src/shared/settings.js
  var DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    currencies: Object.freeze([...DEFAULT_CURRENCIES]),
    displayMode: DEFAULT_DISPLAY_MODE
  });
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
      displayMode,
      version: SETTINGS_VERSION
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
        const cachedRates = cached[STORAGE_KEYS.rates];
        const cachedUpdatedAt = cached[STORAGE_KEYS.ratesUpdatedAt];
        const cachedProviderUpdatedAt = cached[STORAGE_KEYS.ratesProviderUpdatedAt];
        const cachedSource = cached[STORAGE_KEYS.ratesSource];
        const hasCache = cachedRates && typeof cachedRates === "object" && Object.keys(cachedRates).length > 0 && Number.isFinite(cachedUpdatedAt);
        if (!force && hasCache && now() - cachedUpdatedAt < RATE_CACHE_MS) {
          return {
            ok: true,
            cached: true,
            rates: cachedRates,
            updatedAt: cachedUpdatedAt,
            providerUpdatedAt: cachedProviderUpdatedAt,
            source: cachedSource
          };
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
          const message = error instanceof Error ? error.message : "Unknown rate refresh failure";
          if (hasCache) {
            return {
              ok: false,
              cached: true,
              rates: cachedRates,
              updatedAt: cachedUpdatedAt,
              providerUpdatedAt: cachedProviderUpdatedAt,
              source: cachedSource,
              error: message
            };
          }
          return { ok: false, cached: false, error: message };
        } finally {
          clearTimeout(timeout);
        }
      })().catch((error) => ({
        ok: false,
        cached: false,
        error: error instanceof Error ? error.message : "Unknown rate refresh failure"
      })).finally(() => {
        inflight = null;
        inflightForced = false;
      });
      return inflight;
    }
    return { refresh };
  }

  // src/background/index.js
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
    if (alarm.name === RATE_ALARM) void refreshRates({ force: false });
  });
  chrome.commands.onCommand.addListener((command) => {
    if (command === COMMAND_TOGGLE) void toggleEnabled();
  });
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "rates:refresh" || message?.type === "rates:ensure") {
      const force = message.type === "rates:refresh";
      void (async () => {
        try {
          sendResponse(await refreshRates({ force }));
        } catch (error) {
          sendResponse({ ok: false, error: error?.message ?? "Rate refresh failed" });
        }
      })();
      return true;
    }
    if (message?.type === "ping") {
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
      await chrome.storage.sync.remove("convertili_sites");
    } catch (error) {
      console.warn("Convertili: could not initialise settings", error);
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
      console.warn("Convertili: could not create rate alarm", error);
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
        settingsToStorage({ ...settings, enabled })
      );
      showBadge(enabled);
    } catch (error) {
      console.warn("Convertili: could not toggle conversion", error);
    }
  }
  function showBadge(enabled) {
    try {
      chrome.action.setBadgeText({ text: enabled ? "ON" : "OFF" });
      chrome.action.setBadgeBackgroundColor({
        color: enabled ? "#1f8f4e" : "#b42318"
      });
      setTimeout(() => {
        chrome.action.setBadgeText({ text: "" });
      }, 2e3);
    } catch {
    }
  }
})();
