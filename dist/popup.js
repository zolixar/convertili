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

  // src/shared/dom.js
  function createElement(document2, tagName, options = {}, children = []) {
    const { className, text, attrs = {} } = options;
    const element = document2.createElement(tagName);
    if (className) element.className = className;
    if (text !== void 0) element.textContent = text;
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    element.append(...children);
    return element;
  }

  // src/shared/locales/ar.js
  var ar_default = {
    "app.title": "Convertili — الإعدادات",
    "app.subtitle": "الليرة التركية، محوّلة.",
    "toggle.label": "تفعيل تحويل العملة",
    "currencies.heading": "العملات",
    "currencies.hint": "اختر عملة واحدة على الأقل. تُطبّق التغييرات على علامات التبويب المفتوحة فورًا.",
    "currencies.count": "{count} محددة",
    "sites.active": "مفعّل على {site}",
    "sites.paused": "متوقف مؤقتًا · {site}",
    "sites.notActive": "غير مفعّل على هذا الموقع",
    "sites.checking": "جارٍ فحص هذه الصفحة…",
    "sites.convertPage": "تحويل هذه الصفحة",
    "sites.converting": "جارٍ التحويل…",
    "sites.convertError": "تعذّر تحويل هذه الصفحة",
    "sites.generic": "هذه الصفحة",
    "rates.heading": "الأسعار",
    "rates.refresh": "تحديث",
    "rates.refreshLabel": "تحديث أسعار الصرف",
    "rates.refreshing": "جارٍ التحديث…",
    "rates.loading": "جارٍ تحميل الأسعار…",
    "rates.updated": "آخر تحديث {age}",
    "rates.stale": "قديمة",
    "rates.unavailable": "أسعار الصرف غير متاحة الآن. جرّب تحديث.",
    "rates.notDownloaded": "لم يتم تنزيل أسعار الصرف بعد.",
    "rates.source": "المصدر: {source}",
    "rates.refreshFailed": "فشل التحديث؛ تُعرض آخر الأسعار الصحيحة",
    "rates.refreshError": "تعذّر تحديث الأسعار",
    "rates.noConnection": "الأسعار غير متاحة. تحقّق من اتصالك.",
    "quick.heading": "تحويل سريع",
    "quick.amountLabel": "المبلغ بالليرة التركية",
    "quick.hint": "1.234,56 أو 1,234.56",
    "quick.invalid": "هذا المبلغ غير صالح.",
    "quick.unavailable": "الأسعار غير متاحة الآن.",
    "display.heading": "العرض",
    "display.cards": "بطاقات المنتجات",
    "display.compact": "مضغوط",
    "display.full": "الكل",
    "status.enabled": "تم تفعيل التحويل",
    "status.disabled": "تم إيقاف التحويل مؤقتًا",
    "status.keepOne": "أبقِ عملة واحدة محددة على الأقل",
    "status.saveError": "تعذّر حفظ الإعدادات",
    "status.ratesUpdated": "تم تحديث الأسعار",
    "status.pageConverted": "تم تحويل الصفحة. ستظهر الأسعار عند تحميل أسعار الصرف.",
    "status.initError": "تعذّر على Convertili تحميل إعداداته",
    "shortcut.notSet": "لم يتم تعيين اختصار",
    "shortcut.change": "غيّر هذا الاختصار من chrome://extensions/shortcuts",
    "currency.EUR": "يورو",
    "currency.USD": "دولار أمريكي",
    "currency.TND": "دينار تونسي",
    "conversion.aria": "الأسعار المحوّلة: {prices}. فعّل للنسخ.",
    "conversion.copied": "✓ تم النسخ",
    "conversion.copyFailed": "تعذّر نسخ الأسعار المحوّلة",
    "conversion.copyAnnounce": "تم النسخ: {prices}",
    "conversion.ratesTitle": "{prices} · الأسعار {age}",
    "jsonld.heading": "سعر المنتج",
    "jsonld.copy": "نسخ",
    "jsonld.copied": "✓ تم النسخ",
    "jsonld.copyFailed": "تعذّر نسخ السعر المحوّل",
    "jsonld.close": "إغلاق"
  };

  // src/shared/locales/en.js
  var en_default = {
    "app.title": "Convertili — settings",
    "app.subtitle": "Turkish Lira, converted.",
    "toggle.label": "Enable currency conversion",
    "currencies.heading": "Currencies",
    "currencies.hint": "Pick at least one. Changes apply to open tabs immediately.",
    "currencies.count": "{count} selected",
    "sites.active": "Active on {site}",
    "sites.paused": "Paused · {site}",
    "sites.notActive": "Not active on this site",
    "sites.checking": "Checking this page…",
    "sites.convertPage": "Convert this page",
    "sites.converting": "Converting…",
    "sites.convertError": "Could not convert this page",
    "sites.generic": "this page",
    "rates.heading": "Rates",
    "rates.refresh": "Refresh",
    "rates.refreshLabel": "Refresh exchange rates",
    "rates.refreshing": "Refreshing…",
    "rates.loading": "Loading rates…",
    "rates.updated": "Updated {age}",
    "rates.stale": "stale",
    "rates.unavailable": "Rates are unavailable right now. Try Refresh.",
    "rates.notDownloaded": "Rates have not been downloaded yet.",
    "rates.source": "Source: {source}",
    "rates.refreshFailed": "Refresh failed; showing last good rates",
    "rates.refreshError": "Could not refresh rates",
    "rates.noConnection": "Rates unavailable. Check your connection.",
    "quick.heading": "Quick convert",
    "quick.amountLabel": "Amount in Turkish Lira",
    "quick.hint": "1.234,56 or 1,234.56",
    "quick.invalid": "That amount is not valid.",
    "quick.unavailable": "Rates are unavailable right now.",
    "display.heading": "Display",
    "display.cards": "Product cards",
    "display.compact": "Compact",
    "display.full": "All",
    "status.enabled": "Conversion enabled",
    "status.disabled": "Conversion paused",
    "status.keepOne": "Keep at least one currency selected",
    "status.saveError": "Could not save settings",
    "status.ratesUpdated": "Rates updated",
    "status.pageConverted": "Page converted. Prices will appear as rates load.",
    "status.initError": "Convertili could not load its settings",
    "shortcut.notSet": "Shortcut not set",
    "shortcut.change": "Change this shortcut at chrome://extensions/shortcuts",
    "currency.EUR": "Euro",
    "currency.USD": "US Dollar",
    "currency.TND": "Tunisian Dinar",
    "conversion.aria": "Converted prices: {prices}. Activate to copy.",
    "conversion.copied": "✓ Copied",
    "conversion.copyFailed": "Could not copy converted prices",
    "conversion.copyAnnounce": "Copied {prices}",
    "conversion.ratesTitle": "{prices} · rates {age}",
    "jsonld.heading": "Product price",
    "jsonld.copy": "Copy",
    "jsonld.copied": "✓ Copied",
    "jsonld.copyFailed": "Could not copy the converted price",
    "jsonld.close": "Close"
  };

  // src/shared/locales/fr.js
  var fr_default = {
    "app.title": "Convertili — paramètres",
    "app.subtitle": "La livre turque, convertie.",
    "toggle.label": "Activer la conversion de devise",
    "currencies.heading": "Devises",
    "currencies.hint": "Choisissez-en au moins une. Les modifications s’appliquent immédiatement aux onglets ouverts.",
    "currencies.count": "{count} sélectionnée(s)",
    "sites.active": "Actif sur {site}",
    "sites.paused": "En pause · {site}",
    "sites.notActive": "Inactif sur ce site",
    "sites.checking": "Vérification de cette page…",
    "sites.convertPage": "Convertir cette page",
    "sites.converting": "Conversion…",
    "sites.convertError": "Impossible de convertir cette page",
    "sites.generic": "cette page",
    "rates.heading": "Taux",
    "rates.refresh": "Actualiser",
    "rates.refreshLabel": "Actualiser les taux de change",
    "rates.refreshing": "Actualisation…",
    "rates.loading": "Chargement des taux…",
    "rates.updated": "Mis à jour {age}",
    "rates.stale": "obsolète",
    "rates.unavailable": "Les taux sont indisponibles pour le moment. Essayez Actualiser.",
    "rates.notDownloaded": "Les taux n’ont pas encore été téléchargés.",
    "rates.source": "Source : {source}",
    "rates.refreshFailed": "Échec de l’actualisation ; affichage des derniers taux valides",
    "rates.refreshError": "Impossible d’actualiser les taux",
    "rates.noConnection": "Taux indisponibles. Vérifiez votre connexion.",
    "quick.heading": "Conversion rapide",
    "quick.amountLabel": "Montant en livres turques",
    "quick.hint": "1.234,56 ou 1,234.56",
    "quick.invalid": "Ce montant n’est pas valide.",
    "quick.unavailable": "Les taux sont indisponibles pour le moment.",
    "display.heading": "Affichage",
    "display.cards": "Cartes produit",
    "display.compact": "Compact",
    "display.full": "Toutes",
    "status.enabled": "Conversion activée",
    "status.disabled": "Conversion en pause",
    "status.keepOne": "Gardez au moins une devise sélectionnée",
    "status.saveError": "Impossible d’enregistrer les paramètres",
    "status.ratesUpdated": "Taux mis à jour",
    "status.pageConverted": "Page convertie. Les prix apparaîtront dès que les taux seront chargés.",
    "status.initError": "Convertili n’a pas pu charger ses paramètres",
    "shortcut.notSet": "Raccourci non défini",
    "shortcut.change": "Modifiez ce raccourci sur chrome://extensions/shortcuts",
    "currency.EUR": "Euro",
    "currency.USD": "Dollar américain",
    "currency.TND": "Dinar tunisien",
    "conversion.aria": "Prix convertis : {prices}. Activez pour copier.",
    "conversion.copied": "✓ Copié",
    "conversion.copyFailed": "Impossible de copier les prix convertis",
    "conversion.copyAnnounce": "Copié : {prices}",
    "conversion.ratesTitle": "{prices} · taux {age}",
    "jsonld.heading": "Prix du produit",
    "jsonld.copy": "Copier",
    "jsonld.copied": "✓ Copié",
    "jsonld.copyFailed": "Impossible de copier le prix converti",
    "jsonld.close": "Fermer"
  };

  // src/shared/locales/tr.js
  var tr_default = {
    "app.title": "Convertili — ayarlar",
    "app.subtitle": "Türk lirası, dönüştürüldü.",
    "toggle.label": "Para birimi dönüşümünü etkinleştir",
    "currencies.heading": "Para birimleri",
    "currencies.hint": "En az bir tane seçin. Değişiklikler açık sekmelere hemen uygulanır.",
    "currencies.count": "{count} seçili",
    "sites.active": "{site} üzerinde etkin",
    "sites.paused": "Duraklatıldı · {site}",
    "sites.notActive": "Bu sitede etkin değil",
    "sites.checking": "Bu sayfa kontrol ediliyor…",
    "sites.convertPage": "Bu sayfayı dönüştür",
    "sites.converting": "Dönüştürülüyor…",
    "sites.convertError": "Bu sayfa dönüştürülemedi",
    "sites.generic": "Bu sayfa",
    "rates.heading": "Kurlar",
    "rates.refresh": "Yenile",
    "rates.refreshLabel": "Döviz kurlarını yenile",
    "rates.refreshing": "Yenileniyor…",
    "rates.loading": "Kurlar yükleniyor…",
    "rates.updated": "Güncellendi: {age}",
    "rates.stale": "eski",
    "rates.unavailable": "Kurlar şu anda kullanılamıyor. Yenile’yi deneyin.",
    "rates.notDownloaded": "Kurlar henüz indirilmedi.",
    "rates.source": "Kaynak: {source}",
    "rates.refreshFailed": "Yenileme başarısız; son geçerli kurlar gösteriliyor",
    "rates.refreshError": "Kurlar yenilenemedi",
    "rates.noConnection": "Kurlar kullanılamıyor. Bağlantınızı kontrol edin.",
    "quick.heading": "Hızlı dönüştür",
    "quick.amountLabel": "Türk lirası cinsinden tutar",
    "quick.hint": "1.234,56 veya 1,234.56",
    "quick.invalid": "Bu tutar geçerli değil.",
    "quick.unavailable": "Kurlar şu anda kullanılamıyor.",
    "display.heading": "Görünüm",
    "display.cards": "Ürün kartları",
    "display.compact": "Kompakt",
    "display.full": "Tümü",
    "status.enabled": "Dönüşüm etkinleştirildi",
    "status.disabled": "Dönüşüm duraklatıldı",
    "status.keepOne": "En az bir para birimi seçili tutun",
    "status.saveError": "Ayarlar kaydedilemedi",
    "status.ratesUpdated": "Kurlar güncellendi",
    "status.pageConverted": "Sayfa dönüştürüldü. Fiyatlar kurlar yüklendikçe görünecek.",
    "status.initError": "Convertili ayarlarını yükleyemedi",
    "shortcut.notSet": "Kısayol atanmadı",
    "shortcut.change": "Bu kısayolu chrome://extensions/shortcuts adresinden değiştirin",
    "currency.EUR": "Euro",
    "currency.USD": "ABD Doları",
    "currency.TND": "Tunus Dinarı",
    "conversion.aria": "Dönüştürülen fiyatlar: {prices}. Kopyalamak için etkinleştirin.",
    "conversion.copied": "✓ Kopyalandı",
    "conversion.copyFailed": "Dönüştürülen fiyatlar kopyalanamadı",
    "conversion.copyAnnounce": "Kopyalandı: {prices}",
    "conversion.ratesTitle": "{prices} · kurlar {age}",
    "jsonld.heading": "Ürün fiyatı",
    "jsonld.copy": "Kopyala",
    "jsonld.copied": "✓ Kopyalandı",
    "jsonld.copyFailed": "Dönüştürülen fiyat kopyalanamadı",
    "jsonld.close": "Kapat"
  };

  // src/shared/i18n.js
  var DICTIONARIES = Object.freeze({ en: en_default, tr: tr_default, fr: fr_default, ar: ar_default });
  var SUPPORTED_LOCALES = Object.freeze(Object.keys(DICTIONARIES));
  var DEFAULT_LOCALE = "en";
  function resolveLocale(input) {
    const code = String(input ?? "").toLowerCase().split(/[-_]/)[0];
    return Object.hasOwn(DICTIONARIES, code) ? code : DEFAULT_LOCALE;
  }
  function detectLocale() {
    try {
      if (typeof chrome !== "undefined" && chrome.i18n?.getUILanguage) {
        const uiLanguage = chrome.i18n.getUILanguage();
        if (uiLanguage) return uiLanguage;
      }
    } catch {
    }
    try {
      return navigator.language || DEFAULT_LOCALE;
    } catch {
      return DEFAULT_LOCALE;
    }
  }
  function createTranslator(locale2 = DEFAULT_LOCALE) {
    const resolved = resolveLocale(locale2);
    const dictionary = DICTIONARIES[resolved];
    function t2(key, variables = {}) {
      const template = dictionary[key] ?? en_default[key] ?? key;
      return String(template).replace(
        /\{(\w+)\}/g,
        (match, name) => Object.hasOwn(variables, name) ? String(variables[name]) : match
      );
    }
    return {
      locale: resolved,
      rtl: resolved === "ar",
      t: t2
    };
  }

  // src/shared/price-parser.js
  var NUMBER_CANDIDATE = /\d[\d.,\u00A0\u202F\u2007\u2009 ]*\d|\d/g;
  var SKIP_PATTERNS = [
    new RegExp("(?<![\\p{L}])(?:taksit\\p{L}*|aylık|peşin\\p{L}*|vade\\p{L}*|kredi\\p{L}*|bonus\\p{L}*|puan\\p{L}*)(?![\\p{L}])", "iu"),
    /\d+\s*(?:soru|cevap|adet|stok|gün|ay|yıl|kişi)(?![\p{L}])/iu,
    /\d{2}:\d{2}|bugün|güncelleme|takip/iu,
    /(?:TL|TRY|₺)\s*\/|\/\s*(?:lt|kg|adet|metre|m2|m²|gr|ml)(?![\p{L}])/iu
  ];
  function normalizePriceText(value) {
    return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/[\u00A0\u202F\u2007\u2009]/g, " ").replace(/\s+/g, " ").trim();
  }
  function amountTokens(value) {
    const normalized = normalizePriceText(value);
    return (normalized.match(NUMBER_CANDIDATE) ?? []).map((token) => token.trim()).filter((token) => token.length > 0 && /\d/.test(token));
  }
  function parseAmountToken(token) {
    const value = String(token).trim().replace(/[\s\u00A0\u202F\u2007\u2009]/g, "").replace(/[^\d.,]/g, "");
    if (!value || !/\d/.test(value)) return null;
    if (value.includes(".") && value.includes(",")) {
      const decimal = value.lastIndexOf(",") > value.lastIndexOf(".") ? "," : ".";
      const index = value.lastIndexOf(decimal);
      return toFiniteNumber(
        `${value.slice(0, index).replace(/[.,]/g, "")}.${value.slice(index + 1)}`
      );
    }
    const separator = value.includes(",") ? "," : value.includes(".") ? "." : "";
    if (!separator) return toFiniteNumber(value);
    const parts = value.split(separator);
    if (parts.length === 2) {
      const [integer, decimals] = parts;
      if (!integer || !decimals || decimals.length > 3) return null;
      if (decimals.length === 3 && isThousandsGrouping(parts)) {
        return toFiniteNumber(`${integer}${decimals}`);
      }
      return toFiniteNumber(`${integer}.${decimals}`);
    }
    if (isThousandsGrouping(parts)) return toFiniteNumber(parts.join(""));
    const last = parts.pop();
    if (separator === "." && last.length <= 2 && isThousandsGrouping(parts)) {
      return toFiniteNumber(`${parts.join("")}.${last}`);
    }
    return null;
  }
  function isThousandsGrouping(parts) {
    return parts.every(
      (part, index) => index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith("0") : part.length === 3
    );
  }
  function toFiniteNumber(value) {
    if (!/^\d+(?:\.\d+)?$/.test(value)) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  function parseAmountInput(text) {
    const normalized = normalizePriceText(text);
    if (!normalized) return null;
    const tokens = amountTokens(normalized);
    if (tokens.length !== 1) return null;
    const parsed = parseAmountToken(tokens[0]);
    return parsed !== null && parsed > 0 ? parsed : null;
  }

  // src/shared/rates.js
  function tryPerUnit(rates, code) {
    if (!CURRENCY_CODES.includes(code)) return null;
    const rate = rates?.[code];
    return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
  }
  function convertAmount(amount, rates, code) {
    const rate = tryPerUnit(rates, code);
    if (rate === null || !Number.isFinite(amount)) return null;
    return amount / rate;
  }
  function crossRate(rates, from, to) {
    const fromRate = tryPerUnit(rates, from);
    const toRate = tryPerUnit(rates, to);
    if (fromRate === null || toRate === null) return null;
    return fromRate / toRate;
  }
  function isStale(updatedAt, now = Date.now()) {
    return !Number.isFinite(updatedAt) || now - Number(updatedAt) > RATE_STALE_MS;
  }
  function formatMoney(value, locale2 = "en-US") {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    return new Intl.NumberFormat(locale2, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }
  function buildConversions(amount, rates, codes, locale2) {
    const conversions = [];
    for (const code of codes) {
      const value = convertAmount(amount, rates, code);
      if (value !== null) conversions.push({ code, value, formatted: formatMoney(value, locale2) });
    }
    return conversions;
  }
  function formatAge(timestamp, now = Date.now(), locale2 = "en-US", style = "long") {
    if (!Number.isFinite(timestamp)) return "unknown";
    const diff = Math.max(0, now - Number(timestamp));
    const minutes = Math.floor(diff / 6e4);
    const relative = new Intl.RelativeTimeFormat(locale2, { numeric: "auto", style });
    if (minutes < 1) return relative.format(0, "minute");
    if (minutes < 60) return relative.format(-minutes, "minute");
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return relative.format(-hours, "hour");
    const days = Math.floor(hours / 24);
    return relative.format(-days, "day");
  }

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
  function applySettingsChanges(current, changes) {
    if (!SETTING_KEYS.some((key) => key in changes)) return null;
    const raw = settingsToStorage(current);
    for (const [key, change] of Object.entries(changes)) raw[key] = change.newValue;
    return settingsFromStorage(raw);
  }

  // src/shared/sites.js
  function detectSite(hostname) {
    const host = String(hostname ?? "").toLowerCase();
    for (const site of SITES) {
      if (host === site.hostname || host.endsWith(`.${site.hostname}`)) {
        return site.id;
      }
    }
    return null;
  }
  function siteName(siteId) {
    return SITES.find((site) => site.id === siteId)?.name ?? siteId;
  }

  // src/popup/popup.js
  var TOAST_MS = 2200;
  var CONVERT_CHECK_DELAYS_MS = [300, 500];
  var RATE_KEYS = [STORAGE_KEYS.rates, STORAGE_KEYS.ratesUpdatedAt, STORAGE_KEYS.ratesSource];
  var { t, locale, rtl } = createTranslator(detectLocale());
  var byId = (id) => document.getElementById(id);
  var el = (tag, options, children) => createElement(document, tag, options, children);
  var elements = {
    toggle: byId("enableToggle"),
    pageActions: byId("pageActions"),
    convertPage: byId("convertPage"),
    amount: byId("amountInput"),
    quickResults: byId("quickResults"),
    lastUpdated: byId("lastUpdated"),
    refresh: byId("refreshRates"),
    exchanges: byId("exchangeRates"),
    currencyOptions: byId("currencyOptions"),
    currencyCount: byId("currencyCount"),
    displayInputs: document.querySelectorAll('input[name="displayMode"]'),
    siteStatus: byId("siteStatus"),
    shortcut: byId("shortcutHint"),
    version: byId("version"),
    toast: byId("statusNotification")
  };
  var currencyInputs = /* @__PURE__ */ new Map();
  var state = {
    settings: settingsFromStorage({}),
    /** @type {Record<string, number>} */
    rates: {},
    /** @type {number|undefined} */
    ratesUpdatedAt: void 0,
    ratesSource: "",
    /** @type {{ id: number, url?: string }|null} */
    activeTab: null,
    converting: false,
    toastTimer: 0
  };
  void init();
  async function init() {
    try {
      localizeStatic();
      buildCurrencyChips();
      bindEvents();
      await loadState();
      render();
      renderVersion();
      void renderShortcut();
      installStorageListener();
      await updateSiteStatus();
      void ensureRates();
    } catch (error) {
      console.error("Convertili popup failed to initialise", error);
      showToast(t("status.initError"), "danger");
    }
  }
  function localizeStatic() {
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.title = t("app.title");
    for (const node of document.querySelectorAll("[data-i18n]")) {
      node.textContent = t(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll("[data-i18n-aria-label]")) {
      node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel));
    }
    for (const node of document.querySelectorAll("[data-i18n-title]")) {
      node.title = t(node.dataset.i18nTitle);
    }
  }
  function buildCurrencyChips() {
    const chips = CURRENCY_CODES.map((code) => {
      const name = t(`currency.${code}`);
      const input = el("input", {
        className: "visually-hidden",
        attrs: { type: "checkbox", name: "convertili-currency", value: code }
      });
      input.addEventListener("change", onCurrencyChange);
      currencyInputs.set(code, input);
      return el("label", { className: "chip", attrs: { title: name } }, [
        input,
        el("span", {
          className: "chip__symbol",
          text: CURRENCY_SYMBOLS[code] ?? "",
          attrs: { "aria-hidden": "true" }
        }),
        el("span", { text: code }),
        el("span", { className: "visually-hidden", text: name })
      ]);
    });
    elements.currencyOptions.replaceChildren(...chips);
  }
  function bindEvents() {
    elements.toggle.addEventListener("change", onToggleChange);
    elements.refresh.addEventListener("click", () => void refreshRates({ force: true }));
    elements.amount.addEventListener("input", renderQuickConvert);
    elements.convertPage.addEventListener("click", () => void convertCurrentPage());
    for (const input of elements.displayInputs) {
      input.addEventListener("change", onDisplayModeChange);
    }
  }
  async function loadState() {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
      chrome.storage.local.get(RATE_KEYS)
    ]);
    state.settings = settingsFromStorage(sync);
    setRates({
      rates: local[STORAGE_KEYS.rates],
      updatedAt: local[STORAGE_KEYS.ratesUpdatedAt],
      source: local[STORAGE_KEYS.ratesSource]
    });
  }
  function installStorageListener() {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local") onRatesStored(changes);
      if (areaName === "sync") onSettingsStored(changes);
    });
  }
  function render() {
    renderSettings();
    renderRates();
    renderQuickConvert();
  }
  function renderSettings() {
    const { enabled, currencies, displayMode } = state.settings;
    elements.toggle.checked = enabled;
    for (const [code, input] of currencyInputs) input.checked = currencies.includes(code);
    for (const input of elements.displayInputs) input.checked = input.value === displayMode;
    elements.currencyCount.textContent = t("currencies.count", { count: currencies.length });
  }
  function renderRates() {
    const tryRows = [];
    for (const code of CURRENCY_CODES) {
      const rate = tryPerUnit(state.rates, code);
      if (rate !== null) tryRows.push([`1 ${code}`, `= ${formatMoney(rate, locale)} TRY`]);
    }
    const crossRows = [];
    for (const [from, to] of CROSS_RATES) {
      const rate = crossRate(state.rates, from, to);
      if (rate !== null) crossRows.push([`1 ${from}`, `= ${formatMoney(rate, locale)} ${to}`]);
    }
    elements.exchanges.replaceChildren(
      ...tryRows.length === 0 ? [notice(t("rates.unavailable"))] : [tryRows, crossRows].filter((rows) => rows.length > 0).map(rateList)
    );
    renderFreshness();
  }
  function renderFreshness() {
    const label = elements.lastUpdated;
    const { ratesUpdatedAt: updatedAt, ratesSource: source } = state;
    if (!Number.isFinite(updatedAt)) {
      label.textContent = t("rates.notDownloaded");
      label.removeAttribute("title");
      setTone(label, null);
      return;
    }
    const stale = isStale(updatedAt);
    const age = formatAge(updatedAt, Date.now(), locale, "short");
    label.textContent = t("rates.updated", { age }) + (stale ? ` · ${t("rates.stale")}` : "");
    label.title = source ? t("rates.source", { source }) : "";
    setTone(label, stale ? "warning" : null);
  }
  function renderQuickConvert() {
    const raw = elements.amount.value.trim();
    elements.quickResults.replaceChildren(...raw ? [quickResult(raw)] : []);
  }
  function quickResult(raw) {
    const amount = parseAmountInput(raw);
    if (amount === null) return notice(t("quick.invalid"));
    const conversions = buildConversions(amount, state.rates, state.settings.currencies, locale);
    if (conversions.length === 0) return notice(t("quick.unavailable"));
    return rateList(
      conversions.map(({ code, formatted }) => [t(`currency.${code}`), `≈ ${formatted} ${code}`])
    );
  }
  function rateList(rows) {
    return el(
      "dl",
      { className: "rate-list" },
      rows.map(
        ([label, value]) => el("div", { className: "rate-row" }, [el("dt", { text: label }), el("dd", { text: value })])
      )
    );
  }
  function notice(text) {
    return el("p", { className: "notice", text });
  }
  function renderVersion() {
    try {
      elements.version.textContent = `v${chrome.runtime.getManifest().version}`;
    } catch {
      elements.version.textContent = "";
    }
  }
  async function renderShortcut() {
    try {
      const commands = await chrome.commands.getAll();
      const command = commands.find((entry) => entry.name === COMMAND_TOGGLE);
      elements.shortcut.textContent = command?.shortcut || t("shortcut.notSet");
      elements.shortcut.title = t("shortcut.change");
    } catch {
      elements.shortcut.textContent = t("shortcut.notSet");
    }
  }
  function onToggleChange() {
    const enabled = elements.toggle.checked;
    state.settings = { ...state.settings, enabled };
    void persistSettings();
    void updateSiteStatus();
    showToast(t(enabled ? "status.enabled" : "status.disabled"), enabled ? "success" : "warning");
  }
  function onCurrencyChange(event) {
    const currencies = CURRENCY_CODES.filter((code) => currencyInputs.get(code)?.checked);
    if (currencies.length === 0) {
      event.target.checked = true;
      showToast(t("status.keepOne"), "warning");
      return;
    }
    state.settings = { ...state.settings, currencies };
    renderSettings();
    renderQuickConvert();
    void persistSettings();
  }
  function onDisplayModeChange(event) {
    state.settings = { ...state.settings, displayMode: (
      /** @type {HTMLInputElement} */
      event.target.value
    ) };
    void persistSettings();
  }
  function onSettingsStored(changes) {
    const next = applySettingsChanges(state.settings, changes);
    if (!next) return;
    state.settings = next;
    renderSettings();
    renderQuickConvert();
    void updateSiteStatus();
  }
  async function persistSettings() {
    try {
      await chrome.storage.sync.set(settingsToStorage(state.settings));
    } catch (error) {
      console.error("Convertili: could not save settings", error);
      showToast(t("status.saveError"), "danger");
    }
  }
  function setRates({ rates, updatedAt, source }) {
    state.rates = rates && typeof rates === "object" ? (
      /** @type {Record<string, number>} */
      rates
    ) : {};
    state.ratesUpdatedAt = updatedAt;
    state.ratesSource = source ?? "";
  }
  function hasRates() {
    return Object.keys(state.rates).length > 0;
  }
  function onRatesStored(changes) {
    if (!RATE_KEYS.some((key) => key in changes)) return;
    const valueOf = (key, current) => key in changes ? changes[key].newValue : current;
    setRates({
      rates: valueOf(STORAGE_KEYS.rates, state.rates),
      updatedAt: valueOf(STORAGE_KEYS.ratesUpdatedAt, state.ratesUpdatedAt),
      source: valueOf(STORAGE_KEYS.ratesSource, state.ratesSource)
    });
    renderRates();
    renderQuickConvert();
  }
  async function ensureRates() {
    if (hasRates() && !isStale(state.ratesUpdatedAt)) return;
    await refreshRates({ force: false, silent: true });
  }
  async function refreshRates({ force, silent = false }) {
    setRefreshing(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: force ? MESSAGES.refreshRates : MESSAGES.ensureRates
      });
      if (response?.ok) {
        setRates({
          rates: response.rates ?? state.rates,
          updatedAt: response.updatedAt ?? state.ratesUpdatedAt,
          source: response.source ?? state.ratesSource
        });
        renderRates();
        renderQuickConvert();
        if (!silent) showToast(t("status.ratesUpdated"), "success");
      } else if (!silent) {
        showToast(t(response?.rates ? "rates.refreshFailed" : "rates.refreshError"), "danger");
      } else if (!hasRates()) {
        showToast(t("rates.noConnection"), "warning");
      }
    } catch (error) {
      console.error("Convertili: rate refresh request failed", error);
      if (!silent) showToast(t("rates.refreshError"), "danger");
    } finally {
      setRefreshing(false);
    }
  }
  function setRefreshing(busy) {
    const button = elements.refresh;
    button.disabled = busy;
    button.classList.toggle("is-loading", busy);
    button.title = t(busy ? "rates.refreshing" : "rates.refresh");
    if (busy) button.setAttribute("aria-busy", "true");
    else button.removeAttribute("aria-busy");
  }
  async function updateSiteStatus() {
    const tab = await queryActiveTab();
    state.activeTab = tab;
    const site = tab ? await querySite(tab.id) : null;
    if (site) {
      const name = site === "generic" ? t("sites.generic") : siteName(site);
      const { enabled } = state.settings;
      setSiteStatus(t(enabled ? "sites.active" : "sites.paused", { site: name }), enabled ? "success" : "warning");
      setConvertPageVisible(false);
      return true;
    }
    setSiteStatus(t("sites.notActive"), null);
    setConvertPageVisible(state.settings.enabled && /^https?:/i.test(tab?.url ?? ""));
    return false;
  }
  async function queryActiveTab() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      return typeof tab?.id === "number" ? tab : null;
    } catch {
      return null;
    }
  }
  async function querySite(tabId) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, { type: MESSAGES.siteStatus });
      return response?.site ?? null;
    } catch {
      return null;
    }
  }
  async function convertCurrentPage() {
    const tab = state.activeTab;
    if (state.converting || !tab) return;
    state.converting = true;
    elements.convertPage.disabled = true;
    elements.convertPage.textContent = t("sites.converting");
    try {
      const target = { tabId: tab.id };
      const bundle = siteFromUrl(tab.url) ? "content.js" : "generic.js";
      await chrome.scripting.insertCSS({ target, files: ["styles.css"] });
      await chrome.scripting.executeScript({ target, files: [bundle] });
      const converted = await waitForConversion();
      showToast(
        t(converted ? "status.pageConverted" : "sites.convertError"),
        converted ? "success" : "danger"
      );
    } catch (error) {
      console.error("Convertili: could not convert this page", error);
      showToast(t("sites.convertError"), "danger");
    } finally {
      state.converting = false;
      elements.convertPage.disabled = false;
      elements.convertPage.textContent = t("sites.convertPage");
    }
  }
  async function waitForConversion() {
    for (const delay of CONVERT_CHECK_DELAYS_MS) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (await updateSiteStatus()) return true;
    }
    return false;
  }
  function siteFromUrl(url) {
    try {
      return detectSite(new URL(url ?? "").hostname);
    } catch {
      return null;
    }
  }
  function setConvertPageVisible(visible) {
    elements.pageActions.hidden = !visible;
  }
  function setSiteStatus(text, tone) {
    elements.siteStatus.textContent = text;
    setTone(elements.siteStatus, tone);
  }
  function setTone(element, tone) {
    if (tone) element.dataset.tone = tone;
    else delete element.dataset.tone;
  }
  function showToast(message, tone = "success") {
    const toast = elements.toast;
    clearTimeout(state.toastTimer);
    toast.textContent = message;
    setTone(toast, tone);
    toast.classList.remove("is-visible");
    void toast.offsetWidth;
    toast.classList.add("is-visible");
    state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), TOAST_MS);
  }
})();
