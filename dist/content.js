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
  var MAX_CONVERTIBLE_PRICE = 1e10;
  var MAX_PRICE_TEXT_LENGTH = 500;
  var SCAN_DEBOUNCE_MS = 300;

  // src/shared/sites.js
  function detectSite(hostname) {
    const host = String(hostname ?? "").toLowerCase();
    for (const site2 of SITES) {
      if (host === site2.hostname || host.endsWith(`.${site2.hostname}`)) {
        return site2.id;
      }
    }
    return null;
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
  function createTranslator(locale = DEFAULT_LOCALE) {
    const resolved = resolveLocale(locale);
    const dictionary = DICTIONARIES[resolved];
    function t(key, variables = {}) {
      const template = dictionary[key] ?? en_default[key] ?? key;
      return String(template).replace(
        /\{(\w+)\}/g,
        (match, name) => Object.hasOwn(variables, name) ? String(variables[name]) : match
      );
    }
    return {
      locale: resolved,
      rtl: resolved === "ar",
      t
    };
  }

  // src/shared/price-parser.js
  var CURRENCY_TOKEN = /(?:₺|(?<![\p{L}])(?:TL|TRY)(?![\p{L}]))/iu;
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
  function hasCurrencyToken(value) {
    return CURRENCY_TOKEN.test(normalizePriceText(value));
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
  function extractPrice(text) {
    const normalized = normalizePriceText(text);
    if (!normalized || normalized.length > MAX_PRICE_TEXT_LENGTH) return null;
    if (!hasCurrencyToken(normalized)) return null;
    const tokens = amountTokens(normalized);
    if (tokens.length !== 1) return null;
    const parsed = parseAmountToken(tokens[0]);
    if (parsed === null || !Number.isFinite(parsed)) return null;
    if (parsed < 1 || parsed > MAX_CONVERTIBLE_PRICE) return null;
    return parsed;
  }
  function shouldSkipPrice(text, site2 = "") {
    const normalized = normalizePriceText(text);
    if (!normalized) return true;
    if (SKIP_PATTERNS.some((pattern) => pattern.test(normalized))) return true;
    if (site2 === "akakce" && (normalized.includes("/") || /fiyat alarm/i.test(normalized))) {
      return true;
    }
    return false;
  }

  // src/shared/json-ld.js
  function typesOf(value) {
    if (!value || typeof value !== "object") return [];
    const type = (
      /** @type {Record<string, unknown>} */
      value["@type"]
    );
    if (typeof type === "string") return [type];
    if (Array.isArray(type)) return type.filter((item) => typeof item === "string");
    return [];
  }
  function nameOf(value) {
    if (!value || typeof value !== "object") return void 0;
    const name = (
      /** @type {Record<string, unknown>} */
      value.name
    );
    if (typeof name === "string") return name;
    if (name && typeof name === "object") {
      const text = (
        /** @type {Record<string, unknown>} */
        name["@value"]
      );
      if (typeof text === "string") return text;
    }
    return void 0;
  }
  function priceFromOffers(offers, productName) {
    const list = Array.isArray(offers) ? offers : [offers];
    for (const offer of list) {
      if (!offer || typeof offer !== "object") continue;
      const record = (
        /** @type {Record<string, unknown>} */
        offer
      );
      const currency = typeof record.priceCurrency === "string" ? record.priceCurrency.trim().toUpperCase() : "";
      if (currency === "TRY" || currency === "TL") {
        const rawPrice = record.price ?? record.lowPrice ?? record.highPrice ?? record.value;
        if (rawPrice !== void 0 && rawPrice !== null) {
          const price = parseAmountToken(String(rawPrice));
          if (price !== null && price > 0) {
            return { price, currency: "TRY", name: productName };
          }
        }
      }
      if (!currency || currency === "TRY" || currency === "TL") {
        const nested = record.priceSpecification ?? record.offers;
        if (nested) {
          const found = priceFromOffers(nested, productName);
          if (found) return found;
        }
      }
    }
    return null;
  }
  function findProductPriceFromJsonLd(document2) {
    const scripts = document2.querySelectorAll('script[type="application/ld+json"]');
    let found = null;
    function visit(value) {
      if (found || value === null || value === void 0) return;
      if (Array.isArray(value)) {
        for (const item of value) visit(item);
        return;
      }
      if (typeof value !== "object") return;
      const record = (
        /** @type {Record<string, unknown>} */
        value
      );
      if (typesOf(record).some((type) => type.toLowerCase() === "product")) {
        const offerData = record.offers ?? record.priceSpecification;
        if (offerData) {
          found = priceFromOffers(offerData, nameOf(record));
          if (found) return;
        }
      }
      for (const key of ["@graph", "mainEntity", "itemListElement", "item", "hasVariant"]) {
        if (key in record) visit(record[key]);
      }
    }
    for (const script of scripts) {
      const text = script.textContent?.trim();
      if (!text) continue;
      try {
        visit(JSON.parse(text));
      } catch {
      }
    }
    return found;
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
  function isStale(updatedAt, now = Date.now()) {
    return !Number.isFinite(updatedAt) || now - Number(updatedAt) > RATE_STALE_MS;
  }
  function formatMoney(value, locale = "en-US", options = {}) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: options.minimumFractionDigits ?? 2,
      maximumFractionDigits: options.maximumFractionDigits ?? 2
    }).format(value);
  }
  function formatAge(timestamp, now = Date.now(), locale = "en-US") {
    if (!Number.isFinite(timestamp)) return "unknown";
    const diff = Math.max(0, now - Number(timestamp));
    const minutes = Math.floor(diff / 6e4);
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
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

  // src/content/selectors.js
  var TRENDYOL_SELECTORS = [
    // Product cards and product detail
    ".price-container span.discounted",
    ".price-wrapper .discounted",
    ".discounted",
    ".normal-price .price-container span",
    '[data-testid="normal-price"] .price-container span',
    ".current-price-current",
    ".current-price__current",
    ".seller-store-product-card-price",
    ".product-price",
    '[data-testid="selling-price"]',
    '[data-testid="discount-price"]',
    ".selling-price",
    ".discount-price",
    // TY Plus pricing
    ".ty-plus-price-discounted-price",
    ".ty-plus-price-value",
    ".ty-plus-price-content .ty-plus-price-discounted-price",
    '[data-testid="ty-plus-price"] .ty-plus-price-discounted-price',
    // Basket / order summary
    ".basket-product-price-text",
    ".summary-item .price-container .price",
    ".order-total .price",
    ".savings-price",
    // In favorites, "original" is the effective basket price; "discounted"
    // is the crossed-out amount underneath it.
    ".basket-price-original span",
    ".order-header .price",
    ".payment-info .price",
    ".total-amount-text .price",
    ".info-item-value .price",
    ".order-detail .price",
    ".order-summary .price",
    ".campaign-price-content .new-price"
  ];
  var AKAKCE_SELECTORS = [".pt_v8", ".pt_v9", ".pb_v8"];
  var SAHIBINDEN_SELECTORS = [
    ".classified-price-wrapper",
    ".classified-price-container span",
    ".searchResultsPriceValue span",
    ".favorite-feature-price-position"
  ];
  var GENERIC_SELECTORS = [
    ".price",
    ".fiyat",
    ".product-price",
    ".product-price__price",
    ".product__price",
    ".product__price--current",
    ".product-single__price",
    ".price-current",
    ".price__current",
    ".current-price",
    ".price-value",
    ".price-box .price",
    ".product-info .price",
    ".product-summary .price",
    ".product-card__price",
    ".card-price",
    ".listing-price",
    ".productPrice",
    ".product-price-value",
    ".pdp-price",
    ".woocommerce-Price-amount",
    ".price ins",
    ".price .amount",
    ".amount",
    ".money",
    '[itemprop="price"]',
    "[data-price]"
  ];
  var SELECTORS_BY_SITE = Object.freeze({
    trendyol: TRENDYOL_SELECTORS,
    akakce: AKAKCE_SELECTORS,
    sahibinden: SAHIBINDEN_SELECTORS,
    generic: GENERIC_SELECTORS
  });
  var INTERACTIVE_SELECTOR = 'a, button, [role="button"]';
  var PRICE_BLOCK_SELECTOR = ".price-container, .price-wrapper, .product-price";
  var COMPACT_CONTAINER_SELECTOR = '.product-card, .product-card-wrapper, .favorites-product-list, .price-info-area, [data-testid="product-card"], .product-card-item, .p_w_v9, .pl_v9';
  var LINKED_PRICE_BLOCKS = {
    trendyol: [".price-info-area", ".sanitized-basket-price-wrapper", ".basket-price-display"],
    akakce: [".pb_v8"]
  };
  function linkedPriceBlock(element, site2) {
    for (const selector of LINKED_PRICE_BLOCKS[site2] ?? []) {
      const block = element.closest(selector);
      if (block) return block;
    }
    return element.closest(PRICE_BLOCK_SELECTOR) ?? element;
  }
  function priceText(element, site2) {
    const copy = element.cloneNode(true);
    copy.querySelectorAll("convertili-slot, .convertili-conversion").forEach((node) => node.remove());
    if (site2 === "akakce" && element.matches(".pt_v9")) {
      copy.querySelectorAll(":scope > span").forEach((node) => node.remove());
    }
    return copy.textContent;
  }
  function selectorsForSite(site2) {
    return SELECTORS_BY_SITE[site2] ?? [];
  }
  function selectorForSite(site2) {
    return selectorsForSite(site2).join(",");
  }

  // src/content/linked-conversions.js
  var LinkedConversions = class {
    constructor(document2, site2) {
      this.document = document2;
      this.window = document2.defaultView;
      this.site = site2;
      this.entries = /* @__PURE__ */ new Map();
      this.layer = null;
      this.frame = null;
      this.resizeObserver = null;
      this.schedule = () => this.scheduleLayout();
    }
    add(element, button) {
      const interactive = element.closest(INTERACTIVE_SELECTOR);
      let block = linkedPriceBlock(element, this.site);
      if (!interactive.contains(block)) block = element;
      const slot = this.document.createElement("convertili-slot");
      slot.className = button.classList.contains("convertili-conversion--compact") ? "convertili-conversion--compact" : "";
      slot.textContent = button.textContent;
      slot.setAttribute("aria-hidden", "true");
      slot.lang = button.lang;
      slot.dir = button.dir;
      if (block === element && block !== interactive) {
        block.after(slot);
      } else {
        block.appendChild(slot);
      }
      this.ensureLayer();
      button.classList.add("convertili-conversion--linked");
      button.style.setProperty("visibility", "hidden", "important");
      this.layer.appendChild(button);
      this.entries.set(button, { element, slot });
      this.resizeObserver?.observe(slot);
      this.scheduleLayout();
      return slot;
    }
    ensureLayer() {
      if (this.layer?.isConnected) return;
      const layer = this.document.createElement("div");
      layer.className = "convertili-layer";
      this.document.body.appendChild(layer);
      this.layer = layer;
      this.window.addEventListener("scroll", this.schedule, true);
      this.window.addEventListener("resize", this.schedule);
      this.document.addEventListener("load", this.schedule, true);
      if (this.window.ResizeObserver) {
        this.resizeObserver = new this.window.ResizeObserver(this.schedule);
        this.resizeObserver.observe(this.document.body);
      }
    }
    scheduleLayout() {
      if (!this.layer || this.frame !== null || !this.window.requestAnimationFrame) return;
      this.frame = this.window.requestAnimationFrame(() => {
        this.frame = null;
        this.layout();
      });
    }
    layout() {
      const positions = [];
      for (const [button, { element, slot }] of this.entries) {
        if (!element.isConnected || !slot.isConnected) {
          this.remove(button);
          button.remove();
          continue;
        }
        const rect = slot.getBoundingClientRect();
        const sourceStyle = this.window.getComputedStyle(element);
        let visible = element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < this.window.innerHeight && rect.right > 0 && rect.left < this.window.innerWidth && sourceStyle.visibility === "visible" && sourceStyle.opacity !== "0" && this.window.getComputedStyle(slot).visibility === "visible";
        for (let parent = slot.parentElement; visible && parent; parent = parent.parentElement) {
          const style = this.window.getComputedStyle(parent);
          if (style.opacity === "0" || style.visibility !== "visible") visible = false;
          if (parent === this.document.body || parent === this.document.documentElement) continue;
          const bounds = parent.getBoundingClientRect();
          if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) visible = false;
          if (/(hidden|clip|auto|scroll)/.test(style.overflowY) && (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1)) visible = false;
        }
        if (visible && this.document.elementsFromPoint) {
          const x = Math.max(0, Math.min(this.window.innerWidth - 1, rect.left + rect.width / 2));
          const y = Math.max(0, Math.min(this.window.innerHeight - 1, rect.top + rect.height / 2));
          const target = this.document.elementsFromPoint(x, y).find((node) => !this.layer.contains(node));
          visible = Boolean(target && slot.closest(INTERACTIVE_SELECTOR)?.contains(target));
        }
        positions.push({ button, rect, visible });
      }
      for (const { button, rect, visible } of positions) {
        button.style.setProperty("visibility", visible ? "visible" : "hidden", "important");
        button.style.setProperty("left", `${rect.left}px`, "important");
        button.style.setProperty("top", `${rect.top}px`, "important");
        button.style.setProperty("width", `${rect.width}px`, "important");
        button.style.setProperty("height", `${rect.height}px`, "important");
      }
    }
    isConnected(button) {
      const entry = this.entries.get(button);
      return !entry || entry.element.isConnected && entry.slot.isConnected;
    }
    remove(button) {
      const entry = this.entries.get(button);
      if (!entry) return;
      this.resizeObserver?.unobserve(entry.slot);
      entry.slot.remove();
      this.entries.delete(button);
      if (this.entries.size === 0) this.destroy();
    }
    destroy() {
      for (const { slot } of this.entries.values()) slot.remove();
      this.entries.clear();
      this.layer?.remove();
      this.layer = null;
      if (this.frame !== null) this.window.cancelAnimationFrame(this.frame);
      this.frame = null;
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.window.removeEventListener("scroll", this.schedule, true);
      this.window.removeEventListener("resize", this.schedule);
      this.document.removeEventListener("load", this.schedule, true);
    }
  };

  // src/content/converter.js
  var LIVE_REGION_SELECTOR = "[data-convertili-live]";
  var PriceConverter = class {
    /**
     * @param {{
     *   document: Document,
     *   site: string,
     *   settings: { enabled: boolean, currencies: string[], displayMode?: string },
     *   rates: Record<string, number>,
     *   ratesUpdatedAt?: number,
     *   locale?: string,
     *   copyText?: (text: string) => Promise<boolean>,
     *   now?: () => number,
     * }} options
     */
    constructor(options) {
      this.document = options.document;
      this.site = options.site;
      this.settings = options.settings;
      this.rates = options.rates ?? {};
      this.ratesUpdatedAt = options.ratesUpdatedAt;
      this.i18n = createTranslator(options.locale ?? "en-US");
      this.locale = this.i18n.locale;
      this.rtl = this.i18n.rtl;
      this.t = this.i18n.t;
      this.copyText = options.copyText ?? ((text) => this.defaultCopy(text));
      this.now = options.now ?? (() => Date.now());
      this.selector = selectorForSite(this.site);
      this.active = false;
      this.states = /* @__PURE__ */ new Map();
      this.spans = /* @__PURE__ */ new Set();
      this.linked = new LinkedConversions(this.document, this.site);
      this.liveRegion = null;
      this.liveTimer = null;
      this.copyTimers = /* @__PURE__ */ new WeakMap();
      this.scans = 0;
    }
    /** @returns {boolean} */
    enable() {
      if (!this.selector) return false;
      this.active = true;
      this.ensureLiveRegion();
      this.scan();
      return true;
    }
    disable() {
      this.active = false;
      this.removeAll();
    }
    destroy() {
      this.disable();
    }
    /**
     * @param {{ enabled: boolean, currencies: string[], displayMode?: string }} settings
     */
    setSettings(settings) {
      const prev = this.settings;
      this.settings = settings;
      if (!this.active) return;
      const same = prev && prev.enabled === settings.enabled && prev.displayMode === settings.displayMode && prev.currencies.length === settings.currencies.length && prev.currencies.every((code, index) => code === settings.currencies[index]);
      if (!same) this.rerender();
    }
    /**
     * @param {Record<string, number>} rates
     * @param {number|undefined} updatedAt
     */
    setRates(rates, updatedAt) {
      const nextRates = rates ?? {};
      const prevRates = this.rates ?? {};
      const prevKeys = Object.keys(prevRates);
      const nextKeys = Object.keys(nextRates);
      const same = this.ratesUpdatedAt === updatedAt && prevKeys.length === nextKeys.length && nextKeys.every((key) => prevRates[key] === nextRates[key]);
      this.rates = nextRates;
      this.ratesUpdatedAt = updatedAt;
      if (this.active && !same) this.rerender();
    }
    /**
     * Scan the document and upsert conversions. Safe to call repeatedly.
     * @returns {number} number of conversions currently rendered
     */
    scan() {
      if (!this.active) return this.spans.size;
      if (!this.selector || this.settings.currencies.length === 0) return this.spans.size;
      const candidates = Array.from(this.document.querySelectorAll(this.selector));
      const matched = new Set(candidates);
      for (const [element, state] of this.states) {
        if (!matched.has(element) || !state.span.isConnected || !this.linked.isConnected(state.span) || this.hasMatchedDescendant(element)) {
          this.removeState(element);
        }
      }
      for (const element of candidates) {
        if (this.hasMatchedDescendant(element)) continue;
        this.processElement(element);
      }
      this.scans += 1;
      this.linked.scheduleLayout();
      return this.spans.size;
    }
    /**
     * Prefer the innermost matching node. Containers that also match a selector
     * (for example .product-price around .current-price-current) must not each
     * create their own conversion.
     *
     * @param {Element} element
     */
    hasMatchedDescendant(element) {
      return element.querySelector(this.selector) !== null;
    }
    /**
     * @param {Element} element
     */
    processElement(element) {
      const text = normalizePriceText(priceText(element, this.site));
      const state = this.states.get(element);
      if (state && state.text !== text) this.removeState(element);
      if (!text || text.length < 3 || text.length > MAX_PRICE_TEXT_LENGTH) return;
      if (!hasCurrencyToken(text)) return;
      if (shouldSkipPrice(text, this.site)) return;
      const price = extractPrice(text);
      if (price === null) return;
      if (state && state.text === text && state.span.isConnected) return;
      const conversions = this.buildConversions(price);
      if (conversions.length === 0) return;
      this.insert(element, text, conversions);
    }
    /**
     * @param {number} price
     */
    buildConversions(price) {
      const conversions = [];
      for (const code of this.settings.currencies) {
        const value = convertAmount(price, this.rates, code);
        if (value === null) continue;
        conversions.push({
          code,
          value,
          formatted: formatMoney(value, this.locale)
        });
      }
      return conversions;
    }
    /**
     * @param {Element} element
     * @param {string} text
     * @param {{ code: string, value: number, formatted: string }[]} conversions
     */
    insert(element, text, conversions) {
      const anchor = this.findAnchor(element);
      const parent = anchor?.parentNode;
      if (!anchor || !parent) return false;
      const compact = this.settings.displayMode !== "full" && Boolean(element.closest(COMPACT_CONTAINER_SELECTOR));
      const label = conversions.map((item) => `${item.formatted} ${item.code}`).join(" | ");
      const button = this.document.createElement("button");
      button.type = "button";
      button.className = `convertili-conversion${compact ? " convertili-conversion--compact" : ""}`;
      button.dataset.convertiliLabel = this.displayText(conversions, compact);
      button.textContent = button.dataset.convertiliLabel;
      button.lang = this.locale;
      button.dir = this.rtl ? "rtl" : "ltr";
      button.setAttribute("aria-label", this.t("conversion.aria", { prices: label }));
      button.title = this.titleFor(label);
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        void this.handleCopy(button, conversions);
      });
      if (element.closest(INTERACTIVE_SELECTOR)) {
        this.linked.add(element, button);
      } else {
        parent.insertBefore(button, anchor.nextSibling);
      }
      this.states.set(element, { text, span: button, conversions });
      this.spans.add(button);
      return true;
    }
    /**
     * Unlinked prices keep their original/discounted pair together. Linked
     * prices use a local inert slot and a separate native copy button.
     *
     * @param {Element} element
     */
    findAnchor(element) {
      const interactive = element.closest(INTERACTIVE_SELECTOR);
      if (interactive) return interactive;
      return element.closest(PRICE_BLOCK_SELECTOR) ?? element;
    }
    /**
     * @param {{ formatted: string, code: string }[]} conversions
     * @param {boolean} compact
     */
    displayText(conversions, compact) {
      if (conversions.length === 0) return "";
      const joined = conversions.map((item) => `${item.formatted} ${item.code}`).join(" · ");
      if (!compact) return `(≈ ${joined})`;
      if (conversions.length === 1) {
        return `(≈ ${conversions[0].formatted} ${conversions[0].code})`;
      }
      return `(≈ ${conversions[0].formatted} ${conversions[0].code} +${conversions.length - 1})`;
    }
    /**
     * @param {string} label
     */
    titleFor(label) {
      if (!Number.isFinite(this.ratesUpdatedAt)) return label;
      return this.t("conversion.ratesTitle", {
        prices: label,
        age: formatAge(this.ratesUpdatedAt, this.now(), this.locale)
      });
    }
    /**
     * @param {HTMLButtonElement} button
     * @param {{ code: string, value: number, formatted: string }[]} conversions
     */
    async handleCopy(button, conversions) {
      const text = conversions.map((item) => `${item.formatted} ${item.code}`).join(" | ");
      const copied = await this.copyText(text);
      if (!copied) {
        this.announce(this.t("conversion.copyFailed"));
        return;
      }
      this.announce(this.t("conversion.copyAnnounce", { prices: text }));
      const original = button.dataset.convertiliLabel ?? button.textContent ?? "";
      const previousTimer = this.copyTimers.get(button);
      if (previousTimer) clearTimeout(previousTimer);
      button.classList.add("convertili-conversion--copied");
      button.textContent = this.t("conversion.copied");
      const timer = setTimeout(() => {
        if (!button.isConnected) return;
        button.textContent = original;
        button.classList.remove("convertili-conversion--copied");
      }, 1200);
      this.copyTimers.set(button, timer);
    }
    /**
     * @param {string} text
     */
    async defaultCopy(text) {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
      }
      try {
        const textarea = this.document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.cssText = "position:fixed;left:-9999px;top:0";
        this.document.body.appendChild(textarea);
        textarea.select();
        const ok = this.document.execCommand("copy");
        textarea.remove();
        return ok;
      } catch {
        return false;
      }
    }
    ensureLiveRegion() {
      if (this.liveRegion?.isConnected) return;
      const existing = this.document.querySelector(LIVE_REGION_SELECTOR);
      if (existing) {
        this.liveRegion = existing;
        return;
      }
      const region = this.document.createElement("div");
      region.className = "convertili-sr-only";
      region.dataset.convertiliLive = "";
      region.setAttribute("role", "status");
      region.setAttribute("aria-live", "polite");
      this.document.body.appendChild(region);
      this.liveRegion = region;
    }
    /**
     * @param {string} message
     */
    announce(message) {
      this.ensureLiveRegion();
      if (!this.liveRegion) return;
      this.liveRegion.textContent = message;
      if (this.liveTimer) clearTimeout(this.liveTimer);
      this.liveTimer = setTimeout(() => {
        if (this.liveRegion) this.liveRegion.textContent = "";
      }, 2500);
    }
    /**
     * @param {Element} element
     */
    removeState(element) {
      const state = this.states.get(element);
      if (!state) return;
      this.linked.remove(state.span);
      state.span.remove();
      this.spans.delete(state.span);
      this.states.delete(element);
    }
    removeAll() {
      this.linked.destroy();
      for (const span of this.spans) span.remove();
      this.spans.clear();
      this.states.clear();
      if (this.liveRegion) {
        this.liveRegion.remove();
        this.liveRegion = null;
      }
      if (this.liveTimer) {
        clearTimeout(this.liveTimer);
        this.liveTimer = null;
      }
    }
    rerender() {
      if (!this.active) return;
      this.removeAll();
      this.ensureLiveRegion();
      this.scan();
    }
    /** @returns {number} */
    get conversionCount() {
      return this.spans.size;
    }
  };

  // src/content/jsonld-panel.js
  var JsonLdPanel = class {
    /**
     * @param {{
     *   document: Document,
     *   locale?: string,
     *   translator?: ReturnType<typeof createTranslator>,
     *   copyText?: (text: string) => Promise<boolean>,
     * }} options
     */
    constructor(options) {
      this.document = options.document;
      this.i18n = options.translator ?? createTranslator(options.locale ?? "en-US");
      this.locale = this.i18n.locale;
      this.rtl = this.i18n.rtl;
      this.t = this.i18n.t;
      this.copyText = options.copyText ?? ((text) => this.defaultCopy(text));
      this.element = null;
      this.copyButton = null;
      this.live = null;
      this.copyTimer = null;
      this.onDismiss = null;
    }
    /**
     * @param {{
     *   product: { price: number, name?: string },
     *   conversions: { code: string, formatted: string }[],
     *   onDismiss?: () => void,
     * }} options
     */
    render({ product, conversions, onDismiss }) {
      this.remove();
      this.onDismiss = onDismiss ?? null;
      if (!product || conversions.length === 0) return null;
      const document2 = this.document;
      const aside = document2.createElement("aside");
      aside.className = "convertili-jsonld-panel";
      aside.setAttribute("aria-label", this.t("jsonld.heading"));
      aside.lang = this.locale;
      aside.dir = this.rtl ? "rtl" : "ltr";
      const header = document2.createElement("div");
      header.className = "convertili-jsonld-header";
      const title = document2.createElement("span");
      title.className = "convertili-jsonld-title";
      title.textContent = this.t("jsonld.heading");
      const close = document2.createElement("button");
      close.type = "button";
      close.className = "convertili-jsonld-close";
      close.setAttribute("aria-label", this.t("jsonld.close"));
      close.textContent = "×";
      close.addEventListener("click", () => {
        this.remove();
        this.onDismiss?.();
      });
      header.append(title, close);
      aside.append(header);
      if (product.name) {
        const name = document2.createElement("p");
        name.className = "convertili-jsonld-name";
        name.textContent = product.name;
        aside.append(name);
      }
      const original = document2.createElement("p");
      original.className = "convertili-jsonld-original";
      original.textContent = `${formatMoney(product.price, this.locale)} TL`;
      aside.append(original);
      const values = document2.createElement("p");
      values.className = "convertili-jsonld-values";
      values.textContent = conversions.map((item) => `${item.formatted} ${item.code}`).join(" · ");
      aside.append(values);
      const copy = document2.createElement("button");
      copy.type = "button";
      copy.className = "convertili-jsonld-copy";
      copy.textContent = this.t("jsonld.copy");
      copy.addEventListener("click", () => void this.handleCopy(copy, conversions));
      aside.append(copy);
      const live = document2.createElement("span");
      live.className = "convertili-sr-only";
      live.setAttribute("role", "status");
      live.setAttribute("aria-live", "polite");
      aside.append(live);
      document2.body.append(aside);
      this.element = aside;
      this.copyButton = copy;
      this.live = live;
      return aside;
    }
    /**
     * @param {HTMLButtonElement} button
     * @param {{ code: string, formatted: string }[]} conversions
     */
    async handleCopy(button, conversions) {
      const text = conversions.map((item) => `${item.formatted} ${item.code}`).join(" | ");
      const copied = await this.copyText(text);
      if (this.live) {
        this.live.textContent = copied ? this.t("conversion.copyAnnounce", { prices: text }) : this.t("jsonld.copyFailed");
      }
      if (!copied) return;
      if (this.copyTimer) clearTimeout(this.copyTimer);
      button.textContent = this.t("jsonld.copied");
      this.copyTimer = setTimeout(() => {
        if (button.isConnected) button.textContent = this.t("jsonld.copy");
      }, 1200);
    }
    /**
     * @param {string} text
     */
    async defaultCopy(text) {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
      }
      try {
        const textarea = this.document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.cssText = "position:fixed;left:-9999px;top:0";
        this.document.body.appendChild(textarea);
        textarea.select();
        const ok = this.document.execCommand("copy");
        textarea.remove();
        return ok;
      } catch {
        return false;
      }
    }
    remove() {
      if (this.copyTimer) {
        clearTimeout(this.copyTimer);
        this.copyTimer = null;
      }
      this.element?.remove();
      this.element = null;
      this.copyButton = null;
      this.live = null;
    }
  };

  // src/content/runtime.js
  async function startContent(siteId) {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => startContent(siteId), { once: true });
      return;
    }
    const selector = selectorForSite(siteId);
    if (!selector) return;
    let settings = settingsFromStorage({});
    let rates = {};
    let ratesUpdatedAt;
    let converter = null;
    let jsonLdPanel = null;
    let jsonLdDismissedSignature = "";
    let jsonLdSignature = "";
    let observer = null;
    let scanTimer = null;
    let ratesRequest = null;
    let applyScheduled = false;
    let visibleScanPending = false;
    const i18n = createTranslator(detectLocale());
    const locale = i18n.locale;
    await loadStored();
    converter = new PriceConverter({
      document,
      site: siteId,
      settings,
      rates,
      ratesUpdatedAt,
      locale
    });
    jsonLdPanel = new JsonLdPanel({
      document,
      translator: i18n
    });
    apply();
    installStorageListener();
    installMessageListener();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !converter?.active) return;
      if (visibleScanPending) {
        visibleScanPending = false;
        scheduleScan();
      }
    });
    async function loadStored() {
      try {
        const [sync, local] = await Promise.all([
          chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
          chrome.storage.local.get([
            STORAGE_KEYS.rates,
            STORAGE_KEYS.ratesUpdatedAt
          ])
        ]);
        settings = settingsFromStorage(sync);
        rates = local[STORAGE_KEYS.rates] ?? {};
        ratesUpdatedAt = local[STORAGE_KEYS.ratesUpdatedAt];
      } catch (error) {
        console.warn("Convertili: could not load settings", error);
      }
    }
    function installMessageListener() {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message?.type !== "site:status") return false;
        sendResponse({
          ok: true,
          site: siteId,
          enabled: settings.enabled,
          active: converter?.active === true
        });
        return false;
      });
    }
    function shouldRun() {
      return settings.enabled && settings.currencies.length > 0;
    }
    function apply() {
      if (!converter) return;
      converter.setSettings(settings);
      if (shouldRun()) {
        if (!converter.active) converter.enable();
        startObserver();
        if (Object.keys(rates).length === 0 || isStale(ratesUpdatedAt)) {
          void requestRates();
        }
      } else {
        stopObserver();
        converter.disable();
      }
      updateJsonLdFallback();
    }
    function updateJsonLdFallback() {
      if (!jsonLdPanel) return;
      if (!converter?.active || converter.conversionCount > 0) {
        jsonLdPanel.remove();
        jsonLdSignature = "";
        return;
      }
      const product = findProductPriceFromJsonLd(document);
      if (!product) {
        jsonLdPanel.remove();
        jsonLdSignature = "";
        return;
      }
      const conversions = settings.currencies.map((code) => {
        const value = convertAmount(product.price, rates, code);
        return value === null ? null : { code, formatted: formatMoney(value, locale) };
      }).filter(Boolean);
      if (conversions.length === 0) {
        jsonLdPanel.remove();
        jsonLdSignature = "";
        return;
      }
      const signature = JSON.stringify({
        price: product.price,
        name: product.name ?? "",
        conversions
      });
      if (jsonLdDismissedSignature === signature) {
        jsonLdPanel.remove();
        jsonLdSignature = "";
        return;
      }
      if (jsonLdSignature === signature && jsonLdPanel.element?.isConnected) {
        return;
      }
      jsonLdSignature = signature;
      jsonLdPanel.render({
        product,
        conversions,
        onDismiss: () => {
          jsonLdDismissedSignature = signature;
          jsonLdSignature = "";
        }
      });
    }
    function startObserver() {
      if (observer) return;
      observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "open"]
      });
    }
    function stopObserver() {
      if (!observer) return;
      observer.disconnect();
      observer = null;
    }
    function onMutations(mutations) {
      const hostMutations = mutations.filter((mutation) => {
        const element = mutation.target.nodeType === Node.ELEMENT_NODE ? mutation.target : mutation.target.parentElement;
        return !element?.closest(
          ".convertili-conversion, convertili-slot, .convertili-layer, [data-convertili-live], .convertili-jsonld-panel"
        );
      });
      if (hostMutations.length === 0) return;
      converter?.linked.scheduleLayout();
      if (converter) {
        for (const [tracked, state] of converter.states) {
          if (!tracked.isConnected || !state.span.isConnected || !converter.linked.isConnected(state.span)) {
            scheduleScan();
            return;
          }
        }
      }
      for (const mutation of hostMutations) {
        if (mutation.type === "attributes") {
          if (converter?.states.has(mutation.target) || isPriceNode(mutation.target)) {
            scheduleScan();
            return;
          }
          continue;
        }
        if (mutation.type === "characterData") {
          const element = mutation.target.parentElement;
          if (element && !element.closest(".convertili-conversion") && isPriceNode(element)) {
            scheduleScan();
            return;
          }
          continue;
        }
        if (mutation.target.nodeType === Node.ELEMENT_NODE) {
          const target = (
            /** @type {Element} */
            mutation.target
          );
          if (target !== document.body && target !== document.documentElement && isPriceNode(target)) {
            scheduleScan();
            return;
          }
        }
        for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const element = (
            /** @type {Element} */
            node
          );
          if (element.closest(".convertili-conversion")) continue;
          if (isPriceNode(element)) {
            scheduleScan();
            return;
          }
        }
      }
    }
    function isPriceContainer(element) {
      return element.matches(selector) || Boolean(element.closest(selector));
    }
    function isPriceNode(element) {
      return isPriceContainer(element) || Boolean(element.querySelector(selector));
    }
    function scheduleScan() {
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (!converter?.active) return;
        if (document.hidden) {
          scheduleScanAfterVisible();
          return;
        }
        converter.scan();
        updateJsonLdFallback();
      }, SCAN_DEBOUNCE_MS);
    }
    function scheduleScanAfterVisible() {
      visibleScanPending = true;
    }
    function installStorageListener() {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === "local") {
          let ratesChanged = false;
          if (STORAGE_KEYS.rates in changes) {
            rates = changes[STORAGE_KEYS.rates].newValue ?? {};
            ratesChanged = true;
          }
          if (STORAGE_KEYS.ratesUpdatedAt in changes) {
            ratesUpdatedAt = changes[STORAGE_KEYS.ratesUpdatedAt].newValue;
            ratesChanged = true;
          }
          if (ratesChanged && converter) {
            converter.setRates(rates, ratesUpdatedAt);
            updateJsonLdFallback();
          }
          return;
        }
        if (areaName !== "sync") return;
        const relevant = STORAGE_KEYS.enabled in changes || STORAGE_KEYS.currencies in changes || STORAGE_KEYS.displayMode in changes;
        if (!relevant) return;
        const snapshot = {
          ...settingsToStorage(settings)
        };
        for (const [key, change] of Object.entries(changes)) {
          snapshot[key] = change.newValue;
        }
        settings = settingsFromStorage(snapshot);
        if (applyScheduled) return;
        applyScheduled = true;
        queueMicrotask(() => {
          applyScheduled = false;
          apply();
        });
      });
    }
    async function requestRates() {
      if (ratesRequest) return ratesRequest;
      ratesRequest = (async () => {
        try {
          const response = await chrome.runtime.sendMessage({ type: "rates:ensure" });
          if (response?.ok) {
            const local = await chrome.storage.local.get([
              STORAGE_KEYS.rates,
              STORAGE_KEYS.ratesUpdatedAt
            ]);
            const nextRates = local[STORAGE_KEYS.rates] ?? {};
            if (Object.keys(nextRates).length > 0) {
              rates = nextRates;
              ratesUpdatedAt = local[STORAGE_KEYS.ratesUpdatedAt];
              converter?.setRates(rates, ratesUpdatedAt);
              updateJsonLdFallback();
            }
          }
        } catch (error) {
          console.warn("Convertili: could not refresh rates", error);
        }
      })();
      try {
        await ratesRequest;
      } finally {
        ratesRequest = null;
      }
    }
  }

  // src/content/index.js
  var site = detectSite(window.location.hostname);
  if (site && !window.__convertiliContentStarted) {
    window.__convertiliContentStarted = true;
    void startContent(site);
  }
})();
