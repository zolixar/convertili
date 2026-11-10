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
    "rates.heading": "أسعار الصرف",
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
    "quick.hint": "الصيغة التركية (1.234,56) والدولية (1,234.56) مقبولتان.",
    "quick.invalid": "هذا المبلغ غير صالح.",
    "quick.unavailable": "الأسعار غير متاحة الآن.",
    "display.heading": "العرض",
    "display.cards": "بطاقات المنتجات",
    "display.compact": "مضغوط",
    "display.full": "إظهار كل العملات",
    "status.enabled": "تم تفعيل التحويل",
    "status.disabled": "تم إيقاف التحويل مؤقتًا",
    "status.keepOne": "أبقِ عملة واحدة محددة على الأقل",
    "status.saveError": "تعذّر حفظ الإعدادات",
    "status.ratesUpdated": "تم تحديث الأسعار",
    "status.pageConverted": "تم تحويل الصفحة. ستظهر الأسعار عند تحميل أسعار الصرف.",
    "status.initError": "تعذّر على Convertili تحميل إعداداته",
    "shortcut.notSet": "لم يتم تعيين اختصار",
    "shortcut.change": "غيّر هذا الاختصار من chrome://extensions/shortcuts",
    "noscript": "يحتاج Convertili إلى تفعيل JavaScript لتغيير الإعدادات.",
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
    "rates.heading": "Exchange rates",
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
    "quick.hint": "Turkish (1.234,56) and international (1,234.56) formats both work.",
    "quick.invalid": "That amount is not valid.",
    "quick.unavailable": "Rates are unavailable right now.",
    "display.heading": "Display",
    "display.cards": "Product cards",
    "display.compact": "Compact",
    "display.full": "Show every currency",
    "status.enabled": "Conversion enabled",
    "status.disabled": "Conversion paused",
    "status.keepOne": "Keep at least one currency selected",
    "status.saveError": "Could not save settings",
    "status.ratesUpdated": "Rates updated",
    "status.pageConverted": "Page converted. Prices will appear as rates load.",
    "status.initError": "Convertili could not load its settings",
    "shortcut.notSet": "Shortcut not set",
    "shortcut.change": "Change this shortcut at chrome://extensions/shortcuts",
    "noscript": "Convertili needs JavaScript enabled to change settings.",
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
    "rates.heading": "Taux de change",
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
    "quick.hint": "Les formats turc (1.234,56) et international (1,234.56) fonctionnent.",
    "quick.invalid": "Ce montant n’est pas valide.",
    "quick.unavailable": "Les taux sont indisponibles pour le moment.",
    "display.heading": "Affichage",
    "display.cards": "Cartes produit",
    "display.compact": "Compact",
    "display.full": "Afficher toutes les devises",
    "status.enabled": "Conversion activée",
    "status.disabled": "Conversion en pause",
    "status.keepOne": "Gardez au moins une devise sélectionnée",
    "status.saveError": "Impossible d’enregistrer les paramètres",
    "status.ratesUpdated": "Taux mis à jour",
    "status.pageConverted": "Page convertie. Les prix apparaîtront dès que les taux seront chargés.",
    "status.initError": "Convertili n’a pas pu charger ses paramètres",
    "shortcut.notSet": "Raccourci non défini",
    "shortcut.change": "Modifiez ce raccourci sur chrome://extensions/shortcuts",
    "noscript": "Convertili nécessite JavaScript pour modifier les paramètres.",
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
    "rates.heading": "Döviz kurları",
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
    "quick.hint": "Türk (1.234,56) ve uluslararası (1,234.56) biçimler çalışır.",
    "quick.invalid": "Bu tutar geçerli değil.",
    "quick.unavailable": "Kurlar şu anda kullanılamıyor.",
    "display.heading": "Görünüm",
    "display.cards": "Ürün kartları",
    "display.compact": "Kompakt",
    "display.full": "Tüm para birimlerini göster",
    "status.enabled": "Dönüşüm etkinleştirildi",
    "status.disabled": "Dönüşüm duraklatıldı",
    "status.keepOne": "En az bir para birimi seçili tutun",
    "status.saveError": "Ayarlar kaydedilemedi",
    "status.ratesUpdated": "Kurlar güncellendi",
    "status.pageConverted": "Sayfa dönüştürüldü. Fiyatlar kurlar yüklendikçe görünecek.",
    "status.initError": "Convertili ayarlarını yükleyemedi",
    "shortcut.notSet": "Kısayol atanmadı",
    "shortcut.change": "Bu kısayolu chrome://extensions/shortcuts adresinden değiştirin",
    "noscript": "Convertili ayarlarını değiştirmek için JavaScript’i etkinleştirin.",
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
    let value = String(token).trim().replace(/[\s\u00A0\u202F\u2007\u2009]/g, "").replace(/[^\d.,]/g, "");
    if (!value || !/\d/.test(value)) return null;
    const dotCount = (value.match(/\./g) ?? []).length;
    const commaCount = (value.match(/,/g) ?? []).length;
    if (dotCount > 0 && commaCount > 0) {
      const lastDot = value.lastIndexOf(".");
      const lastComma = value.lastIndexOf(",");
      if (lastComma > lastDot) {
        value = value.replace(/\./g, "");
        const commaIndex = value.lastIndexOf(",");
        value = `${value.slice(0, commaIndex).replace(/,/g, "")}.${value.slice(commaIndex + 1)}`;
      } else {
        value = value.replace(/,/g, "");
        const dotIndex = value.lastIndexOf(".");
        value = `${value.slice(0, dotIndex).replace(/\./g, "")}.${value.slice(dotIndex + 1)}`;
      }
      return toFiniteNumber(value);
    }
    if (commaCount > 0) {
      if (commaCount === 1) {
        const [integer, decimals] = value.split(",");
        if (!integer || !decimals) return null;
        if (decimals.length <= 2) return toFiniteNumber(`${integer}.${decimals}`);
        if (decimals.length === 3 && integer.length <= 3 && !integer.startsWith("0")) {
          return toFiniteNumber(`${integer}${decimals}`);
        }
        if (decimals.length > 3) return null;
        return toFiniteNumber(`${integer}.${decimals}`);
      }
      const parts = value.split(",");
      if (parts.every(
        (part, index) => index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith("0") : part.length === 3
      )) {
        return toFiniteNumber(parts.join(""));
      }
      return null;
    }
    if (dotCount > 0) {
      if (dotCount === 1) {
        const [integer, decimals] = value.split(".");
        if (!integer || !decimals) return null;
        if (decimals.length <= 2) return toFiniteNumber(`${integer}.${decimals}`);
        if (decimals.length === 3 && integer.length <= 3 && !integer.startsWith("0")) {
          return toFiniteNumber(`${integer}${decimals}`);
        }
        if (decimals.length > 3) return null;
        return toFiniteNumber(`${integer}.${decimals}`);
      }
      const parts = value.split(".");
      if (parts.every(
        (part, index) => index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith("0") : part.length === 3
      )) {
        return toFiniteNumber(parts.join(""));
      }
      const last = parts.pop();
      if (last && last.length <= 2 && parts.every(
        (part, index) => index === 0 ? part.length >= 1 && part.length <= 3 && !part.startsWith("0") : part.length === 3
      )) {
        return toFiniteNumber(`${parts.join("")}.${last}`);
      }
      return null;
    }
    return toFiniteNumber(value);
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
    if (parsed === null || parsed <= 0) return null;
    return parsed;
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
  function formatMoney(value, locale2 = "en-US", options = {}) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    return new Intl.NumberFormat(locale2, {
      minimumFractionDigits: options.minimumFractionDigits ?? 2,
      maximumFractionDigits: options.maximumFractionDigits ?? 2
    }).format(value);
  }
  function formatRate(value, locale2 = "en-US") {
    return formatMoney(value, locale2, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function formatAge(timestamp, now = Date.now(), locale2 = "en-US") {
    if (!Number.isFinite(timestamp)) return "unknown";
    const diff = Math.max(0, now - Number(timestamp));
    const minutes = Math.floor(diff / 6e4);
    const relative = new Intl.RelativeTimeFormat(locale2, { numeric: "auto" });
    if (minutes < 1) return relative.format(0, "minute");
    if (minutes < 60) return relative.format(-minutes, "minute");
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return relative.format(-hours, "hour");
    const days = Math.floor(hours / 24);
    return relative.format(-days, "day");
  }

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
  var i18n = createTranslator(detectLocale());
  var { t, locale, rtl } = i18n;
  document.documentElement.lang = locale;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.title = t("app.title");
  var elements = {
    toggle: document.getElementById("enableToggle"),
    currencyOptions: document.getElementById("currencyOptions"),
    currencyCount: document.getElementById("currencyCount"),
    displayInputs: document.querySelectorAll('input[name="displayMode"]'),
    pageActions: document.getElementById("pageActions"),
    convertPage: document.getElementById("convertPage"),
    exchanges: document.getElementById("exchangeRates"),
    lastUpdated: document.getElementById("lastUpdated"),
    refresh: document.getElementById("refreshRates"),
    amount: document.getElementById("amountInput"),
    quickResults: document.getElementById("quickResults"),
    siteStatus: document.getElementById("siteStatus"),
    version: document.getElementById("version"),
    shortcut: document.getElementById("shortcutHint"),
    status: document.getElementById("statusNotification")
  };
  var state = {
    settings: settingsFromStorage({}),
    rates: {},
    ratesUpdatedAt: void 0,
    ratesSource: "",
    statusTimer: null,
    activeTabId: void 0,
    activeTabSite: null,
    convertingPage: false
  };
  var currencyInputs = /* @__PURE__ */ new Map();
  void init();
  async function init() {
    try {
      localizeStatic();
      buildCurrencies();
      bindStaticEvents();
      await loadState();
      renderSettings();
      renderRates();
      renderQuickConvert();
      renderVersion();
      renderShortcut();
      installStorageListener();
      await updateSiteStatus();
      void ensureRates();
    } catch (error) {
      console.error("Convertili popup failed to initialise", error);
      showStatus(t("status.initError"), "error");
    }
  }
  function localizeStatic() {
    for (const element of document.querySelectorAll("[data-i18n]")) {
      element.textContent = t(element.dataset.i18n);
    }
    for (const element of document.querySelectorAll("[data-i18n-aria-label]")) {
      element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    }
    elements.refresh?.setAttribute("aria-label", t("rates.refreshLabel"));
    elements.toggle?.setAttribute("aria-label", t("toggle.label"));
  }
  function buildCurrencies() {
    const fragment = document.createDocumentFragment();
    for (const currency of CURRENCIES) {
      const label = document.createElement("label");
      label.className = "currency-option";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = currency.code;
      input.name = "convertili-currency";
      input.addEventListener("change", onCurrencyChange);
      const code = document.createElement("span");
      code.className = "currency-code";
      code.textContent = currency.code;
      const name = document.createElement("span");
      name.className = "currency-name";
      name.textContent = t(`currency.${currency.code}`);
      const check = document.createElement("span");
      check.className = "check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      label.append(input, code, name, check);
      fragment.append(label);
      currencyInputs.set(currency.code, input);
    }
    elements.currencyOptions.append(fragment);
  }
  function bindStaticEvents() {
    elements.toggle.addEventListener("change", onToggleChange);
    elements.refresh.addEventListener("click", () => void refreshRates(true));
    elements.amount.addEventListener("input", renderQuickConvert);
    elements.convertPage.addEventListener("click", () => void convertCurrentPage());
    for (const input of elements.displayInputs) {
      input.addEventListener("change", onDisplayModeChange);
    }
  }
  async function loadState() {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
      chrome.storage.local.get([
        STORAGE_KEYS.rates,
        STORAGE_KEYS.ratesUpdatedAt,
        STORAGE_KEYS.ratesSource
      ])
    ]);
    state.settings = settingsFromStorage(sync);
    applyRates({
      rates: local[STORAGE_KEYS.rates] ?? {},
      updatedAt: local[STORAGE_KEYS.ratesUpdatedAt],
      source: local[STORAGE_KEYS.ratesSource] ?? ""
    });
  }
  function renderSettings() {
    elements.toggle.checked = state.settings.enabled;
    elements.toggle.setAttribute("aria-checked", String(state.settings.enabled));
    for (const [code, input] of currencyInputs) {
      const selected = state.settings.currencies.includes(code);
      input.checked = selected;
      input.closest(".currency-option")?.classList.toggle("selected", selected);
    }
    for (const input of elements.displayInputs) {
      const selected = input.value === state.settings.displayMode;
      input.checked = selected;
      input.closest(".radio-option")?.classList.toggle("selected", selected);
    }
    elements.currencyCount.textContent = t("currencies.count", {
      count: state.settings.currencies.length
    });
  }
  function renderRates() {
    const list = elements.exchanges;
    list.replaceChildren();
    const available = CURRENCIES.map(({ code }) => ({ code, rate: tryPerUnit(state.rates, code) })).filter((entry) => entry.rate !== null);
    if (available.length === 0) {
      appendEmptyRow(list, t("rates.unavailable"));
    } else {
      for (const entry of available) {
        appendRateRow(
          list,
          `1 ${entry.code}`,
          `= ${formatRate(entry.rate, locale)} TRY`
        );
      }
      for (const code of ["EUR", "USD"]) {
        const rate = crossRate(state.rates, code, "TND");
        if (rate !== null) {
          appendRateRow(list, `1 ${code}`, `= ${formatRate(rate, locale)} TND`);
        }
      }
    }
    const updatedAt = state.ratesUpdatedAt;
    if (Number.isFinite(updatedAt)) {
      const stale = isStale(updatedAt);
      const age = formatAge(updatedAt, Date.now(), locale);
      elements.lastUpdated.textContent = t("rates.updated", { age }) + (stale ? ` · ${t("rates.stale")}` : "");
      elements.lastUpdated.classList.toggle("warning", stale);
      elements.lastUpdated.title = state.ratesSource ? t("rates.source", { source: state.ratesSource }) : "";
    } else {
      elements.lastUpdated.textContent = t("rates.notDownloaded");
      elements.lastUpdated.classList.remove("warning");
      elements.lastUpdated.removeAttribute("title");
    }
  }
  function renderQuickConvert() {
    const list = elements.quickResults;
    list.replaceChildren();
    const raw = elements.amount.value.trim();
    if (!raw) return;
    const amount = parseAmountInput(raw);
    if (amount === null) {
      appendEmptyRow(list, t("quick.invalid"));
      return;
    }
    let added = 0;
    for (const code of state.settings.currencies) {
      const value = convertAmount(amount, state.rates, code);
      if (value === null) continue;
      appendRateRow(
        list,
        `₺${formatMoney(amount, locale)}`,
        `≈ ${formatMoney(value, locale)} ${code}`
      );
      added += 1;
    }
    if (added === 0) {
      appendEmptyRow(list, t("quick.unavailable"));
    }
  }
  function appendRateRow(list, label, value) {
    const row = document.createElement("div");
    row.className = "rate-row";
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    row.append(term, description);
    list.append(row);
  }
  function appendEmptyRow(list, text) {
    const row = document.createElement("div");
    row.className = "rate-row empty";
    const term = document.createElement("dt");
    term.textContent = text;
    row.append(term);
    list.append(row);
  }
  function onToggleChange() {
    state.settings.enabled = elements.toggle.checked;
    elements.toggle.setAttribute("aria-checked", String(state.settings.enabled));
    void persistSettings();
    void updateSiteStatus();
    showStatus(
      state.settings.enabled ? t("status.enabled") : t("status.disabled"),
      state.settings.enabled ? "success" : "warning"
    );
  }
  function onCurrencyChange(event) {
    const selected = selectedCurrencies();
    if (selected.length === 0) {
      event.target.checked = true;
      showStatus(t("status.keepOne"), "warning");
      return;
    }
    state.settings.currencies = selected;
    renderSettings();
    renderRates();
    renderQuickConvert();
    void persistSettings();
  }
  function onDisplayModeChange(event) {
    state.settings.displayMode = event.target.value;
    renderSettings();
    void persistSettings();
  }
  function selectedCurrencies() {
    return CURRENCIES.map((currency) => currency.code).filter(
      (code) => currencyInputs.get(code)?.checked
    );
  }
  async function persistSettings() {
    try {
      await chrome.storage.sync.set(settingsToStorage(state.settings));
    } catch (error) {
      console.error("Convertili: could not save settings", error);
      showStatus(t("status.saveError"), "error");
    }
  }
  function applyRates({ rates, updatedAt, source }) {
    state.rates = rates && typeof rates === "object" ? rates : {};
    state.ratesUpdatedAt = updatedAt;
    state.ratesSource = source ?? "";
    renderRates();
    renderQuickConvert();
  }
  async function ensureRates() {
    if (state.rates && Object.keys(state.rates).length > 0 && !isStale(state.ratesUpdatedAt)) {
      return;
    }
    await refreshRates(false, { silent: true });
  }
  async function refreshRates(force, options = {}) {
    const silent = options.silent === true;
    elements.refresh.disabled = true;
    elements.refresh.textContent = t("rates.refreshing");
    try {
      const response = await chrome.runtime.sendMessage({
        type: force ? "rates:refresh" : "rates:ensure"
      });
      if (response?.ok) {
        applyRates({
          rates: response.rates ?? state.rates,
          updatedAt: response.updatedAt ?? state.ratesUpdatedAt,
          source: response.source ?? state.ratesSource
        });
        if (!silent) showStatus(t("status.ratesUpdated"), "success");
        return;
      }
      if (!silent) {
        showStatus(
          response?.error ? t("rates.refreshFailed") : t("rates.refreshError"),
          "error"
        );
      } else if (!state.rates || Object.keys(state.rates).length === 0) {
        showStatus(t("rates.noConnection"), "warning");
      }
    } catch (error) {
      console.error("Convertili: rate refresh request failed", error);
      if (!silent) showStatus(t("rates.refreshError"), "error");
    } finally {
      elements.refresh.disabled = false;
      elements.refresh.textContent = t("rates.refresh");
    }
  }
  function installStorageListener() {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local") {
        let changed = false;
        const next = {
          rates: state.rates,
          updatedAt: state.ratesUpdatedAt,
          source: state.ratesSource
        };
        if (STORAGE_KEYS.rates in changes) {
          next.rates = changes[STORAGE_KEYS.rates].newValue ?? {};
          changed = true;
        }
        if (STORAGE_KEYS.ratesUpdatedAt in changes) {
          next.updatedAt = changes[STORAGE_KEYS.ratesUpdatedAt].newValue;
          changed = true;
        }
        if (STORAGE_KEYS.ratesSource in changes) {
          next.source = changes[STORAGE_KEYS.ratesSource].newValue ?? "";
          changed = true;
        }
        if (changed) applyRates(next);
        return;
      }
      if (areaName !== "sync") return;
      const relevant = STORAGE_KEYS.enabled in changes || STORAGE_KEYS.currencies in changes || STORAGE_KEYS.displayMode in changes;
      if (!relevant) return;
      const snapshot = settingsToStorage(state.settings);
      for (const [key, change] of Object.entries(changes)) {
        snapshot[key] = change.newValue;
      }
      state.settings = settingsFromStorage(snapshot);
      renderSettings();
      renderRates();
      renderQuickConvert();
      void updateSiteStatus();
    });
  }
  async function updateSiteStatus() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs?.[0];
      state.activeTabId = tab?.id;
      if (typeof state.activeTabId !== "number") {
        setConvertPageVisible(false);
        setSiteStatus(t("sites.notActive"), "");
        return false;
      }
      let response = null;
      try {
        response = await chrome.tabs.sendMessage(state.activeTabId, {
          type: "site:status"
        });
      } catch {
        response = null;
      }
      if (response?.site) {
        setConvertPageVisible(false);
        const name = response.site === "generic" ? t("sites.generic") : siteName(response.site);
        if (!state.settings.enabled) {
          setSiteStatus(t("sites.paused", { site: name }), "disabled");
        } else {
          setSiteStatus(t("sites.active", { site: name }), "active");
        }
        return true;
      }
      let knownSite = null;
      try {
        knownSite = detectSite(new URL(tab.url).hostname);
      } catch {
        knownSite = null;
      }
      state.activeTabSite = knownSite;
      setSiteStatus(t("sites.notActive"), "");
      setConvertPageVisible(
        Boolean(
          state.settings.enabled && typeof tab.url === "string" && /^https?:/i.test(tab.url)
        )
      );
      return false;
    } catch {
      state.activeTabSite = null;
      setConvertPageVisible(false);
      setSiteStatus(t("sites.notActive"), "");
      return false;
    }
  }
  async function convertCurrentPage() {
    if (state.convertingPage || typeof state.activeTabId !== "number") return;
    state.convertingPage = true;
    elements.convertPage.disabled = true;
    elements.convertPage.textContent = t("sites.converting");
    try {
      await chrome.scripting.insertCSS({
        target: { tabId: state.activeTabId },
        files: ["styles.css"]
      });
      await chrome.scripting.executeScript({
        target: { tabId: state.activeTabId },
        files: [state.activeTabSite ? "content.js" : "generic.js"]
      });
      await new Promise((resolve) => setTimeout(resolve, 300));
      let active = await updateSiteStatus();
      if (!active) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        active = await updateSiteStatus();
      }
      if (active) {
        showStatus(t("status.pageConverted"), "success");
      } else {
        showStatus(t("sites.convertError"), "error");
      }
    } catch (error) {
      console.error("Convertili: could not convert this page", error);
      showStatus(t("sites.convertError"), "error");
    } finally {
      state.convertingPage = false;
      elements.convertPage.disabled = false;
      elements.convertPage.textContent = t("sites.convertPage");
    }
  }
  function setConvertPageVisible(visible) {
    elements.convertPage.hidden = !visible;
    elements.pageActions.hidden = !visible;
    if (visible) elements.convertPage.textContent = t("sites.convertPage");
  }
  function setSiteStatus(text, stateName) {
    elements.siteStatus.textContent = text;
    if (stateName) {
      elements.siteStatus.dataset.state = stateName;
    } else {
      delete elements.siteStatus.dataset.state;
    }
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
      elements.shortcut.textContent = command?.shortcut ?? t("shortcut.notSet");
      elements.shortcut.title = t("shortcut.change");
    } catch {
      elements.shortcut.textContent = t("shortcut.notSet");
    }
  }
  function showStatus(message, type = "success", duration = 2200) {
    if (state.statusTimer) clearTimeout(state.statusTimer);
    elements.status.textContent = message;
    elements.status.className = `status-notification ${type}`;
    void elements.status.offsetWidth;
    elements.status.classList.add("show");
    state.statusTimer = setTimeout(() => {
      elements.status.classList.remove("show");
      state.statusTimer = null;
    }, duration);
  }
})();
