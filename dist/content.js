(() => {
  // src/shared/constants.js
  var STORAGE_KEYS = Object.freeze({
    enabled: "convertili_enabled",
    currencies: "convertili_currencies",
    displayMode: "convertili_display_mode",
    feePercent: "convertili_fee_percent",
    accent: "convertili_accent",
    settingsVersion: "convertili_settings_version",
    rates: "convertili_rates",
    ratesUpdatedAt: "convertili_rates_updated_at",
    ratesProviderUpdatedAt: "convertili_rates_provider_updated_at",
    ratesSource: "convertili_rates_source"
  });
  var LEGACY_SYNC_KEYS = Object.freeze(["convertili_sites"]);
  var SETTINGS_VERSION = 6;
  var DISPLAY_MODES = Object.freeze(["compact", "full"]);
  var DEFAULT_DISPLAY_MODE = "compact";
  var ACCENTS = Object.freeze(["graphite", "blue", "green", "purple", "pink", "orange"]);
  var DEFAULT_ACCENT = "graphite";
  var RATE_CACHE_MS = 60 * 60 * 1e3;
  var RATE_STALE_MS = 24 * 60 * 60 * 1e3;
  var RATE_PROVIDER_STALE_MS = 48 * 60 * 60 * 1e3;
  var RATE_SOURCE = "open.er-api.com";
  var FALLBACK_RATE_SOURCE = "currency-api (jsDelivr)";
  var RATE_CREDITS = Object.freeze({
    [RATE_SOURCE]: { name: "Exchange Rate API", url: "https://www.exchangerate-api.com" },
    [FALLBACK_RATE_SOURCE]: { name: "currency-api", url: "https://github.com/fawazahmed0/exchange-api" }
  });
  var DEFAULT_CURRENCIES = Object.freeze(["EUR", "USD", "TND"]);
  var MAX_CURRENCIES = 6;
  var CURRENCY_SYMBOLS = Object.freeze({ EUR: "€", USD: "$", TND: "DT" });
  var MAX_FEE_PERCENT = 10;
  var CROSS_RATES = Object.freeze([["EUR", "TND"], ["USD", "TND"]]);
  var SITES = Object.freeze([
    { id: "trendyol", name: "Trendyol", hostname: "trendyol.com" },
    { id: "hepsiburada", name: "Hepsiburada", hostname: "hepsiburada.com" },
    { id: "n11", name: "N11", hostname: "n11.com" },
    { id: "akakce", name: "Akakce", hostname: "akakce.com" },
    { id: "sahibinden", name: "Sahibinden", hostname: "sahibinden.com" }
  ]);
  var PROJECT_URL = "https://github.com/zolixar/convertili";
  var PRIVACY_URL = `${PROJECT_URL}/blob/main/PRIVACY.md`;
  var REPORT_ISSUE_URL = `${PROJECT_URL}/issues/new?template=broken-page.md`;
  var MESSAGES = Object.freeze({
    ensureRates: "rates:ensure",
    refreshRates: "rates:refresh",
    siteStatus: "site:status"
  });
  var MIN_CONVERTIBLE_PRICE = 1;
  var MAX_CONVERTIBLE_PRICE = 1e10;
  var MAX_PRICE_TEXT_LENGTH = 500;
  var SCAN_DEBOUNCE_MS = 300;
  var SCAN_MAX_WAIT_MS = 1200;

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
    "manifest.name": "Convertili — محوّل الليرة التركية",
    "manifest.description": "حوّل أسعار الليرة التركية إلى EUR وUSD وTND على Trendyol وHepsiburada وN11 وAkakce وSahibinden والمتاجر التي تختارها.",
    "manifest.actionTitle": "إعدادات Convertili",
    "manifest.toggleCommand": "تشغيل تحويل العملة أو إيقافه",
    "toggle.label": "تفعيل تحويل العملة",
    "currencies.heading": "العملات",
    "currencies.hint": "اختر عملة واحدة على الأقل. تُطبّق التغييرات على علامات التبويب المفتوحة فورًا.",
    "currencies.count": "{count} محددة",
    "currencies.add": "إضافة",
    "currencies.addLabel": "إضافة عملات أو إزالتها",
    "currencies.search": "ابحث عن عملة",
    "currencies.remove": "إزالة {currency}",
    "currencies.noMatch": "لا توجد عملة مطابقة.",
    "sites.active": "مفعّل على {site}",
    "sites.paused": "متوقف مؤقتًا · {site}",
    "sites.noPrices": "لم يُعثر على أسعار بالليرة هنا",
    "sites.notActive": "غير مفعّل على هذا الموقع",
    "sites.checking": "جارٍ فحص هذه الصفحة…",
    "sites.convertPage": "تحويل هذه الصفحة",
    "sites.converting": "جارٍ التحويل…",
    "sites.convertError": "تعذّر تحويل هذه الصفحة",
    "sites.generic": "هذه الصفحة",
    "sites.always": "التحويل دائمًا على {site}",
    "sites.alwaysHint": "يطلب Chrome الإذن مرة واحدة لهذا الموقع فقط.",
    "sites.heading": "يُحوَّل دائمًا",
    "sites.count": "{count} مواقع",
    "sites.countOne": "موقع واحد",
    "sites.remove": "إيقاف التحويل على {site}",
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
    "rates.credit": "الأسعار من {provider}",
    "rates.checked": "آخر فحص {age}",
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
    "accent.heading": "لون التمييز",
    "accent.graphite": "غرافيت",
    "accent.blue": "أزرق",
    "accent.green": "أخضر",
    "accent.purple": "بنفسجي",
    "accent.pink": "وردي",
    "accent.orange": "برتقالي",
    "fee.heading": "رسوم البطاقة",
    "fee.hint": "تُضاف إلى كل تحويل",
    "fee.label": "رسوم البطاقة بالنسبة المئوية",
    "fee.included": "تشمل رسوم بطاقة {fee}٪",
    "status.enabled": "تم تفعيل التحويل",
    "status.disabled": "تم إيقاف التحويل مؤقتًا",
    "status.keepOne": "أبقِ عملة واحدة محددة على الأقل",
    "status.maxCurrencies": "اختر حتى {max} عملات",
    "status.feeSaved": "تم ضبط رسوم البطاقة على {fee}٪",
    "status.saveError": "تعذّر حفظ الإعدادات",
    "status.ratesUpdated": "تم تحديث الأسعار",
    "status.pageConverted": "تم تحويل الصفحة. ستظهر الأسعار عند تحميل أسعار الصرف.",
    "status.alwaysOn": "سيتم تحويل {site} تلقائيًا",
    "status.alwaysOff": "لن يتم تحويل {site} تلقائيًا بعد الآن",
    "status.alwaysDenied": "لم يتم منح الإذن لهذا الموقع",
    "status.initError": "تعذّر على Convertili تحميل إعداداته",
    "shortcut.notSet": "لم يتم تعيين اختصار",
    "shortcut.change": "غيّر هذا الاختصار من chrome://extensions/shortcuts",
    "report.label": "الإبلاغ عن مشكلة في هذه الصفحة",
    "report.copied": "تم نسخ التقرير. الصقه في بلاغ GitHub.",
    "report.failed": "تعذّر نسخ التقرير",
    "welcome.title": "مرحبًا بك في Convertili",
    "welcome.heading": "Convertili جاهز",
    "welcome.intro": "تعرض أسعار الليرة التركية الآن قيمتها بالعملات التي تختارها، بجوار السعر مباشرةً.",
    "welcome.exampleName": "مثال: قلاية هوائية، 6 لتر",
    "welcome.sitesHeading": "أين يعمل",
    "welcome.pinHeading": "اجعله على بُعد نقرة",
    "welcome.pinSteps": "انقر على أيقونة قطعة الأحجية في شريط أدوات Chrome، ثم على الدبوس بجوار Convertili.",
    "welcome.privacy": "لا تتبّع، ولا يغادر أي محتوى من الصفحات متصفحك. الطلب الوحيد الذي يجريه Convertili هو لأسعار الصرف.",
    "welcome.hero": "أسعار الليرة التركية، بعملتك.",
    "welcome.nav.how": "كيف يعمل",
    "welcome.nav.features": "الميزات",
    "welcome.nav.shops": "المتاجر",
    "welcome.nav.shortcut": "الاختصار",
    "welcome.nav.cta": "ثبّت Convertili",
    "welcome.cta.try": "جرّب المحوّل",
    "welcome.cta.shortcut": "يشغّل التحويل أو يوقفه",
    "welcome.launcher.label": "المبلغ بالليرة التركية، أو عملة للتصفية",
    "welcome.launcher.placeholder": "اكتب مبلغًا، مثل 1.299,90",
    "welcome.launcher.tab.convert": "تحويل",
    "welcome.launcher.tab.rates": "الأسعار",
    "welcome.launcher.tab.shops": "المتاجر",
    "welcome.launcher.empty": "اكتب مبلغًا بالليرة لتحويله.",
    "welcome.launcher.noMatch": "لا توجد نتائج تطابق “{query}”.",
    "welcome.launcher.copy": "نسخ",
    "welcome.launcher.open": "فتح",
    "welcome.launcher.navigate": "تنقّل",
    "welcome.launcher.copied": "تم نسخ {value}",
    "welcome.launcher.example": "أسعار تجريبية حتى تُحمَّل أسعارك الحقيقية.",
    "welcome.launcher.auto": "تلقائي",
    "welcome.launcher.onDemand": "عند الطلب",
    "welcome.features.heading": "مصمّم لطريقة تسوّقك",
    "welcome.features.inline.title": "بجوار السعر مباشرةً",
    "welcome.features.inline.text": "يعرض كل سعر قيمته بعملاتك دون فتح أي شيء.",
    "welcome.features.copy.title": "انقر للنسخ",
    "welcome.features.copy.text": "الصق السعر المحوَّل في محادثة أو ملاحظة أو جدول. جرّب ذلك.",
    "welcome.features.always.title": "أي متجر، والقرار لك",
    "welcome.features.always.text": "حوّل صفحة واحدة، أو فعّل التحويل دائمًا لتذكّر الموقع.",
    "welcome.features.theme.title": "الصفحات الفاتحة والداكنة",
    "welcome.features.theme.text": "تتحول التحويلات إلى ألوان داكنة في المتاجر الداكنة.",
    "welcome.features.rates.title": "شفاف بشأن حداثة الأسعار",
    "welcome.features.rates.text": "اعرف متى نشر المزوّد الأسعار، لا متى جُلبت فقط.",
    "welcome.features.privacy.title": "الخصوصية في التصميم",
    "welcome.keyboard.heading": "اختصار واحد لكل الألسنة",
    "welcome.keyboard.intro": "شغّل التحويل أو أوقفه من أي صفحة. جرّب الضغط على المفاتيح.",
    "welcome.keyboard.fast.title": "سريع",
    "welcome.keyboard.fast.text": "بلا نقرات ولا نوافذ.",
    "welcome.keyboard.live.title": "فوري",
    "welcome.keyboard.live.text": "تتحدّث الألسنة المفتوحة فورًا.",
    "welcome.keyboard.local.title": "محلي",
    "welcome.keyboard.local.text": "لا شيء يغادر متصفحك.",
    "welcome.keyboard.yours.title": "خاص بك",
    "welcome.keyboard.yours.text": "غيّره من chrome://extensions/shortcuts.",
    "welcome.shops.intro": "دعم مدمج لأكبر المتاجر التركية، ونقرة واحدة لبقية المتاجر.",
    "welcome.shops.all": "الكل",
    "welcome.shops.marketplace": "الأسواق",
    "welcome.shops.comparison": "مقارنة الأسعار",
    "welcome.shops.classifieds": "الإعلانات المبوّبة",
    "welcome.shops.anyShop": "أي متجر",
    "welcome.shop.trendyol": "بطاقات المنتجات وصفحاتها والسلة والطلبات",
    "welcome.shop.hepsiburada": "نتائج البحث والقوائم وصفحات المنتجات",
    "welcome.shop.n11": "البحث والعروض وصفحات المنتجات",
    "welcome.shop.akakce": "كل عرض تاجر في قائمة الأسعار",
    "welcome.shop.sahibinden": "الإعلانات ونتائج البحث والمفضلة",
    "welcome.shop.any.title": "أي متجر آخر",
    "welcome.shop.any": "حوّل الصفحة مرة واحدة، أو دائمًا على ذلك الموقع",
    "welcome.footer.product": "المنتج",
    "welcome.footer.help": "المساعدة",
    "welcome.footer.source": "الشيفرة المصدرية",
    "welcome.footer.privacy": "الخصوصية",
    "welcome.footer.license": "مرخّص بـ MIT · بلا تتبّع",
    "conversion.aria": "الأسعار المحوّلة: {prices}. فعّل للنسخ.",
    "conversion.copied": "✓ تم النسخ",
    "conversion.copyFailed": "تعذّر نسخ الأسعار المحوّلة",
    "conversion.copyAnnounce": "تم النسخ: {prices}",
    "conversion.ratesTitle": "{prices} · الأسعار {age}",
    "conversion.fee": "شاملة رسوم بطاقة {fee}٪",
    "context.convert": "تحويل “%s” باستخدام Convertili",
    "selection.heading": "المبلغ المحدد",
    "selection.invalid": "حدد مبلغًا بالليرة التركية، مثل 1.234,56 TL.",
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
    "manifest.name": "Convertili — Turkish Lira Converter",
    "manifest.description": "Convert Turkish Lira prices to EUR, USD and TND on Trendyol, Hepsiburada, N11, Akakce, Sahibinden and shops you choose.",
    "manifest.actionTitle": "Convertili settings",
    "manifest.toggleCommand": "Toggle currency conversion on or off",
    "toggle.label": "Enable currency conversion",
    "currencies.heading": "Currencies",
    "currencies.hint": "Pick at least one. Changes apply to open tabs immediately.",
    "currencies.count": "{count} selected",
    "currencies.add": "Add",
    "currencies.addLabel": "Add or remove currencies",
    "currencies.search": "Search currencies",
    "currencies.remove": "Remove {currency}",
    "currencies.noMatch": "No currency matches.",
    "sites.active": "Active on {site}",
    "sites.paused": "Paused · {site}",
    "sites.noPrices": "No lira prices found here",
    "sites.notActive": "Not active on this site",
    "sites.checking": "Checking this page…",
    "sites.convertPage": "Convert this page",
    "sites.converting": "Converting…",
    "sites.convertError": "Could not convert this page",
    "sites.generic": "this page",
    "sites.always": "Always convert on {site}",
    "sites.alwaysHint": "Chrome asks once for access to this site only.",
    "sites.heading": "Always converted",
    "sites.count": "{count} sites",
    "sites.countOne": "1 site",
    "sites.remove": "Stop converting {site}",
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
    "rates.credit": "Rates by {provider}",
    "rates.checked": "Checked {age}",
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
    "accent.heading": "Accent colour",
    "accent.graphite": "Graphite",
    "accent.blue": "Blue",
    "accent.green": "Green",
    "accent.purple": "Purple",
    "accent.pink": "Pink",
    "accent.orange": "Orange",
    "fee.heading": "Card fee",
    "fee.hint": "Added to every conversion",
    "fee.label": "Card fee in percent",
    "fee.included": "Includes a {fee}% card fee",
    "status.enabled": "Conversion enabled",
    "status.disabled": "Conversion paused",
    "status.keepOne": "Keep at least one currency selected",
    "status.maxCurrencies": "Pick up to {max} currencies",
    "status.feeSaved": "Card fee set to {fee}%",
    "status.saveError": "Could not save settings",
    "status.ratesUpdated": "Rates updated",
    "status.pageConverted": "Page converted. Prices will appear as rates load.",
    "status.alwaysOn": "{site} will be converted automatically",
    "status.alwaysOff": "{site} will no longer be converted automatically",
    "status.alwaysDenied": "Access to this site was not granted",
    "status.initError": "Convertili could not load its settings",
    "shortcut.notSet": "Shortcut not set",
    "shortcut.change": "Change this shortcut at chrome://extensions/shortcuts",
    "report.label": "Report a problem with this page",
    "report.copied": "Report copied. Paste it into the GitHub issue.",
    "report.failed": "Could not copy the report",
    "welcome.title": "Welcome to Convertili",
    "welcome.heading": "Convertili is ready",
    "welcome.intro": "Turkish Lira prices now show their value in the currencies you choose, right next to the price.",
    "welcome.exampleName": "Example: air fryer, 6 L",
    "welcome.sitesHeading": "Where it works",
    "welcome.pinHeading": "Keep it one click away",
    "welcome.pinSteps": "Click the puzzle icon in Chrome's toolbar, then the pin next to Convertili.",
    "welcome.privacy": "No tracking, and no page content leaves your browser. The only request Convertili makes is for exchange rates.",
    "welcome.hero": "Turkish Lira prices, in your currency.",
    "welcome.nav.how": "How it works",
    "welcome.nav.features": "Features",
    "welcome.nav.shops": "Shops",
    "welcome.nav.shortcut": "Shortcut",
    "welcome.nav.cta": "Pin Convertili",
    "welcome.cta.try": "Try the converter",
    "welcome.cta.shortcut": "turns conversion on or off",
    "welcome.launcher.label": "Amount in Turkish Lira, or a currency to filter",
    "welcome.launcher.placeholder": "Type an amount, like 1.299,90",
    "welcome.launcher.tab.convert": "Convert",
    "welcome.launcher.tab.rates": "Rates",
    "welcome.launcher.tab.shops": "Shops",
    "welcome.launcher.empty": "Type an amount in TL to convert it.",
    "welcome.launcher.noMatch": "Nothing matches “{query}”.",
    "welcome.launcher.copy": "Copy",
    "welcome.launcher.open": "Open",
    "welcome.launcher.navigate": "Navigate",
    "welcome.launcher.copied": "Copied {value}",
    "welcome.launcher.example": "Example rates until your real rates load.",
    "welcome.launcher.auto": "Automatic",
    "welcome.launcher.onDemand": "On demand",
    "welcome.features.heading": "Built for the way you shop",
    "welcome.features.inline.title": "Right next to the price",
    "welcome.features.inline.text": "Every price shows its value in your currencies, without opening anything.",
    "welcome.features.copy.title": "Click to copy",
    "welcome.features.copy.text": "Paste a converted price into a chat, a note or a spreadsheet. Try it.",
    "welcome.features.always.title": "Any shop, your call",
    "welcome.features.always.text": "Convert one page, or tick Always convert to remember the site.",
    "welcome.features.theme.title": "Light and dark pages",
    "welcome.features.theme.text": "Conversions switch to dark colours on dark shops.",
    "welcome.features.rates.title": "Honest about freshness",
    "welcome.features.rates.text": "See when the provider published the rates, not just when they were fetched.",
    "welcome.features.privacy.title": "Private by design",
    "welcome.keyboard.heading": "One shortcut, every tab",
    "welcome.keyboard.intro": "Turn conversion on or off from any page. Try pressing the keys.",
    "welcome.keyboard.fast.title": "Fast",
    "welcome.keyboard.fast.text": "No clicks, no popup.",
    "welcome.keyboard.live.title": "Live",
    "welcome.keyboard.live.text": "Open tabs update right away.",
    "welcome.keyboard.local.title": "Local",
    "welcome.keyboard.local.text": "Nothing leaves your browser.",
    "welcome.keyboard.yours.title": "Yours",
    "welcome.keyboard.yours.text": "Change it at chrome://extensions/shortcuts.",
    "welcome.shops.intro": "Built-in support for Turkey’s biggest shops, and one click for the rest.",
    "welcome.shops.all": "All",
    "welcome.shops.marketplace": "Marketplaces",
    "welcome.shops.comparison": "Price comparison",
    "welcome.shops.classifieds": "Classifieds",
    "welcome.shops.anyShop": "Any shop",
    "welcome.shop.trendyol": "Product cards, product pages, basket and orders",
    "welcome.shop.hepsiburada": "Search results, listings and product pages",
    "welcome.shop.n11": "Search, deals and product pages",
    "welcome.shop.akakce": "Every merchant offer in a price list",
    "welcome.shop.sahibinden": "Listings, search results and favourites",
    "welcome.shop.any.title": "Any other shop",
    "welcome.shop.any": "Convert this page once, or always on that site",
    "welcome.footer.product": "Product",
    "welcome.footer.help": "Help",
    "welcome.footer.source": "Source code",
    "welcome.footer.privacy": "Privacy",
    "welcome.footer.license": "MIT licensed · No tracking",
    "conversion.aria": "Converted prices: {prices}. Activate to copy.",
    "conversion.copied": "✓ Copied",
    "conversion.copyFailed": "Could not copy converted prices",
    "conversion.copyAnnounce": "Copied {prices}",
    "conversion.ratesTitle": "{prices} · rates {age}",
    "conversion.fee": "incl. {fee}% card fee",
    "context.convert": "Convert “%s” with Convertili",
    "selection.heading": "Selected amount",
    "selection.invalid": "Select an amount in Turkish Lira, like 1.234,56 TL.",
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
    "manifest.name": "Convertili — Convertisseur de livre turque",
    "manifest.description": "Convertit les prix en livres turques en EUR, USD et TND sur Trendyol, Hepsiburada, N11, Akakce, Sahibinden et vos boutiques.",
    "manifest.actionTitle": "Paramètres de Convertili",
    "manifest.toggleCommand": "Activer ou désactiver la conversion de devise",
    "toggle.label": "Activer la conversion de devise",
    "currencies.heading": "Devises",
    "currencies.hint": "Choisissez-en au moins une. Les modifications s’appliquent immédiatement aux onglets ouverts.",
    "currencies.count": "{count} sélectionnée(s)",
    "currencies.add": "Ajouter",
    "currencies.addLabel": "Ajouter ou retirer des devises",
    "currencies.search": "Rechercher une devise",
    "currencies.remove": "Retirer {currency}",
    "currencies.noMatch": "Aucune devise ne correspond.",
    "sites.active": "Actif sur {site}",
    "sites.paused": "En pause · {site}",
    "sites.noPrices": "Aucun prix en livres trouvé ici",
    "sites.notActive": "Inactif sur ce site",
    "sites.checking": "Vérification de cette page…",
    "sites.convertPage": "Convertir cette page",
    "sites.converting": "Conversion…",
    "sites.convertError": "Impossible de convertir cette page",
    "sites.generic": "cette page",
    "sites.always": "Toujours convertir sur {site}",
    "sites.alwaysHint": "Chrome demande une seule fois l’accès à ce site uniquement.",
    "sites.heading": "Toujours convertis",
    "sites.count": "{count} sites",
    "sites.countOne": "1 site",
    "sites.remove": "Ne plus convertir {site}",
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
    "rates.credit": "Taux fournis par {provider}",
    "rates.checked": "Vérifié {age}",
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
    "accent.heading": "Couleur d’accent",
    "accent.graphite": "Graphite",
    "accent.blue": "Bleu",
    "accent.green": "Vert",
    "accent.purple": "Violet",
    "accent.pink": "Rose",
    "accent.orange": "Orange",
    "fee.heading": "Frais de carte",
    "fee.hint": "Ajoutés à chaque conversion",
    "fee.label": "Frais de carte en pourcentage",
    "fee.included": "Inclut {fee} % de frais de carte",
    "status.enabled": "Conversion activée",
    "status.disabled": "Conversion en pause",
    "status.keepOne": "Gardez au moins une devise sélectionnée",
    "status.maxCurrencies": "Choisissez jusqu’à {max} devises",
    "status.feeSaved": "Frais de carte réglés sur {fee} %",
    "status.saveError": "Impossible d’enregistrer les paramètres",
    "status.ratesUpdated": "Taux mis à jour",
    "status.pageConverted": "Page convertie. Les prix apparaîtront dès que les taux seront chargés.",
    "status.alwaysOn": "{site} sera converti automatiquement",
    "status.alwaysOff": "{site} ne sera plus converti automatiquement",
    "status.alwaysDenied": "L’accès à ce site n’a pas été accordé",
    "status.initError": "Convertili n’a pas pu charger ses paramètres",
    "shortcut.notSet": "Raccourci non défini",
    "shortcut.change": "Modifiez ce raccourci sur chrome://extensions/shortcuts",
    "report.label": "Signaler un problème sur cette page",
    "report.copied": "Rapport copié. Collez-le dans le ticket GitHub.",
    "report.failed": "Impossible de copier le rapport",
    "welcome.title": "Bienvenue dans Convertili",
    "welcome.heading": "Convertili est prêt",
    "welcome.intro": "Les prix en livres turques affichent désormais leur valeur dans les devises de votre choix, juste à côté du prix.",
    "welcome.exampleName": "Exemple : friteuse sans huile, 6 L",
    "welcome.sitesHeading": "Où cela fonctionne",
    "welcome.pinHeading": "Gardez-le à portée de clic",
    "welcome.pinSteps": "Cliquez sur l’icône de puzzle dans la barre d’outils de Chrome, puis sur l’épingle à côté de Convertili.",
    "welcome.privacy": "Aucun suivi, et aucun contenu de page ne quitte votre navigateur. La seule requête de Convertili concerne les taux de change.",
    "welcome.hero": "Les prix en livres turques, dans votre devise.",
    "welcome.nav.how": "Fonctionnement",
    "welcome.nav.features": "Fonctionnalités",
    "welcome.nav.shops": "Boutiques",
    "welcome.nav.shortcut": "Raccourci",
    "welcome.nav.cta": "Épingler Convertili",
    "welcome.cta.try": "Essayer le convertisseur",
    "welcome.cta.shortcut": "active ou désactive la conversion",
    "welcome.launcher.label": "Montant en livres turques, ou une devise à filtrer",
    "welcome.launcher.placeholder": "Saisissez un montant, ex. 1.299,90",
    "welcome.launcher.tab.convert": "Convertir",
    "welcome.launcher.tab.rates": "Taux",
    "welcome.launcher.tab.shops": "Boutiques",
    "welcome.launcher.empty": "Saisissez un montant en TL pour le convertir.",
    "welcome.launcher.noMatch": "Aucun résultat pour « {query} ».",
    "welcome.launcher.copy": "Copier",
    "welcome.launcher.open": "Ouvrir",
    "welcome.launcher.navigate": "Naviguer",
    "welcome.launcher.copied": "{value} copié",
    "welcome.launcher.example": "Taux d’exemple en attendant vos vrais taux.",
    "welcome.launcher.auto": "Automatique",
    "welcome.launcher.onDemand": "À la demande",
    "welcome.features.heading": "Pensé pour votre façon d’acheter",
    "welcome.features.inline.title": "Juste à côté du prix",
    "welcome.features.inline.text": "Chaque prix affiche sa valeur dans vos devises, sans rien ouvrir.",
    "welcome.features.copy.title": "Cliquer pour copier",
    "welcome.features.copy.text": "Collez un prix converti dans une discussion, une note ou un tableur. Essayez.",
    "welcome.features.always.title": "N’importe quelle boutique, à vous de choisir",
    "welcome.features.always.text": "Convertissez une page, ou cochez Toujours convertir pour retenir le site.",
    "welcome.features.theme.title": "Pages claires et sombres",
    "welcome.features.theme.text": "Les conversions passent en couleurs sombres sur les boutiques sombres.",
    "welcome.features.rates.title": "Transparent sur la fraîcheur",
    "welcome.features.rates.text": "Voyez quand le fournisseur a publié les taux, pas seulement quand ils ont été récupérés.",
    "welcome.features.privacy.title": "Respect de la vie privée",
    "welcome.keyboard.heading": "Un raccourci, tous les onglets",
    "welcome.keyboard.intro": "Activez ou désactivez la conversion depuis n’importe quelle page. Essayez d’appuyer sur les touches.",
    "welcome.keyboard.fast.title": "Rapide",
    "welcome.keyboard.fast.text": "Sans clic, sans fenêtre.",
    "welcome.keyboard.live.title": "Instantané",
    "welcome.keyboard.live.text": "Les onglets ouverts se mettent à jour aussitôt.",
    "welcome.keyboard.local.title": "Local",
    "welcome.keyboard.local.text": "Rien ne quitte votre navigateur.",
    "welcome.keyboard.yours.title": "Personnalisable",
    "welcome.keyboard.yours.text": "Modifiez-le dans chrome://extensions/shortcuts.",
    "welcome.shops.intro": "Prise en charge intégrée des plus grandes boutiques turques, et un clic pour les autres.",
    "welcome.shops.all": "Toutes",
    "welcome.shops.marketplace": "Places de marché",
    "welcome.shops.comparison": "Comparateurs",
    "welcome.shops.classifieds": "Petites annonces",
    "welcome.shops.anyShop": "Toute boutique",
    "welcome.shop.trendyol": "Fiches produits, pages produit, panier et commandes",
    "welcome.shop.hepsiburada": "Résultats de recherche, listes et pages produit",
    "welcome.shop.n11": "Recherche, bons plans et pages produit",
    "welcome.shop.akakce": "Chaque offre marchande d’une liste de prix",
    "welcome.shop.sahibinden": "Annonces, résultats de recherche et favoris",
    "welcome.shop.any.title": "Toute autre boutique",
    "welcome.shop.any": "Convertir cette page une fois, ou toujours sur ce site",
    "welcome.footer.product": "Produit",
    "welcome.footer.help": "Aide",
    "welcome.footer.source": "Code source",
    "welcome.footer.privacy": "Confidentialité",
    "welcome.footer.license": "Licence MIT · Aucun suivi",
    "conversion.aria": "Prix convertis : {prices}. Activez pour copier.",
    "conversion.copied": "✓ Copié",
    "conversion.copyFailed": "Impossible de copier les prix convertis",
    "conversion.copyAnnounce": "Copié : {prices}",
    "conversion.ratesTitle": "{prices} · taux {age}",
    "conversion.fee": "frais de carte de {fee} % inclus",
    "context.convert": "Convertir « %s » avec Convertili",
    "selection.heading": "Montant sélectionné",
    "selection.invalid": "Sélectionnez un montant en livres turques, comme 1.234,56 TL.",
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
    "manifest.name": "Convertili — Türk Lirası Çevirici",
    "manifest.description": "Trendyol, Hepsiburada, N11, Akakçe, Sahibinden ve seçtiğiniz mağazalarda TL fiyatlarını EUR, USD ve TND'ye çevirin.",
    "manifest.actionTitle": "Convertili ayarları",
    "manifest.toggleCommand": "Para birimi dönüşümünü aç veya kapat",
    "toggle.label": "Para birimi dönüşümünü etkinleştir",
    "currencies.heading": "Para birimleri",
    "currencies.hint": "En az bir tane seçin. Değişiklikler açık sekmelere hemen uygulanır.",
    "currencies.count": "{count} seçili",
    "currencies.add": "Ekle",
    "currencies.addLabel": "Para birimi ekle veya kaldır",
    "currencies.search": "Para birimi ara",
    "currencies.remove": "{currency} kaldır",
    "currencies.noMatch": "Eşleşen para birimi yok.",
    "sites.active": "{site} üzerinde etkin",
    "sites.paused": "Duraklatıldı · {site}",
    "sites.noPrices": "Burada TL fiyatı bulunamadı",
    "sites.notActive": "Bu sitede etkin değil",
    "sites.checking": "Bu sayfa kontrol ediliyor…",
    "sites.convertPage": "Bu sayfayı dönüştür",
    "sites.converting": "Dönüştürülüyor…",
    "sites.convertError": "Bu sayfa dönüştürülemedi",
    "sites.generic": "Bu sayfa",
    "sites.always": "{site} sitesinde her zaman çevir",
    "sites.alwaysHint": "Chrome yalnızca bu site için bir kez izin ister.",
    "sites.heading": "Her zaman çevrilenler",
    "sites.count": "{count} site",
    "sites.countOne": "1 site",
    "sites.remove": "{site} için çevirmeyi durdur",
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
    "rates.credit": "Kurlar: {provider}",
    "rates.checked": "Kontrol edildi: {age}",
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
    "accent.heading": "Vurgu rengi",
    "accent.graphite": "Grafit",
    "accent.blue": "Mavi",
    "accent.green": "Yeşil",
    "accent.purple": "Mor",
    "accent.pink": "Pembe",
    "accent.orange": "Turuncu",
    "fee.heading": "Kart ücreti",
    "fee.hint": "Her dönüşüme eklenir",
    "fee.label": "Yüzde olarak kart ücreti",
    "fee.included": "%{fee} kart ücreti dahildir",
    "status.enabled": "Dönüşüm etkinleştirildi",
    "status.disabled": "Dönüşüm duraklatıldı",
    "status.keepOne": "En az bir para birimi seçili tutun",
    "status.maxCurrencies": "En fazla {max} para birimi seçin",
    "status.feeSaved": "Kart ücreti %{fee} olarak ayarlandı",
    "status.saveError": "Ayarlar kaydedilemedi",
    "status.ratesUpdated": "Kurlar güncellendi",
    "status.pageConverted": "Sayfa dönüştürüldü. Fiyatlar kurlar yüklendikçe görünecek.",
    "status.alwaysOn": "{site} artık otomatik çevrilecek",
    "status.alwaysOff": "{site} artık otomatik çevrilmeyecek",
    "status.alwaysDenied": "Bu site için izin verilmedi",
    "status.initError": "Convertili ayarlarını yükleyemedi",
    "shortcut.notSet": "Kısayol atanmadı",
    "shortcut.change": "Bu kısayolu chrome://extensions/shortcuts adresinden değiştirin",
    "report.label": "Bu sayfadaki bir sorunu bildir",
    "report.copied": "Rapor kopyalandı. GitHub sorununa yapıştırın.",
    "report.failed": "Rapor kopyalanamadı",
    "welcome.title": "Convertili'ye hoş geldiniz",
    "welcome.heading": "Convertili hazır",
    "welcome.intro": "Türk lirası fiyatlarının seçtiğiniz para birimlerindeki karşılığı artık fiyatın hemen yanında görünür.",
    "welcome.exampleName": "Örnek: airfryer, 6 L",
    "welcome.sitesHeading": "Nerede çalışır",
    "welcome.pinHeading": "Bir tık uzağınızda tutun",
    "welcome.pinSteps": "Chrome araç çubuğundaki yapboz simgesine, ardından Convertili'nin yanındaki raptiyeye tıklayın.",
    "welcome.privacy": "İzleme yok ve hiçbir sayfa içeriği tarayıcınızdan çıkmaz. Convertili'nin yaptığı tek istek döviz kurları içindir.",
    "welcome.hero": "Türk lirası fiyatları, kendi para biriminizde.",
    "welcome.nav.how": "Nasıl çalışır",
    "welcome.nav.features": "Özellikler",
    "welcome.nav.shops": "Mağazalar",
    "welcome.nav.shortcut": "Kısayol",
    "welcome.nav.cta": "Convertili'yi sabitle",
    "welcome.cta.try": "Çeviriciyi deneyin",
    "welcome.cta.shortcut": "dönüşümü açar veya kapatır",
    "welcome.launcher.label": "Türk lirası tutarı veya filtrelenecek para birimi",
    "welcome.launcher.placeholder": "Bir tutar yazın, ör. 1.299,90",
    "welcome.launcher.tab.convert": "Çevir",
    "welcome.launcher.tab.rates": "Kurlar",
    "welcome.launcher.tab.shops": "Mağazalar",
    "welcome.launcher.empty": "Çevirmek için TL cinsinden bir tutar yazın.",
    "welcome.launcher.noMatch": "“{query}” ile eşleşen sonuç yok.",
    "welcome.launcher.copy": "Kopyala",
    "welcome.launcher.open": "Aç",
    "welcome.launcher.navigate": "Gezin",
    "welcome.launcher.copied": "{value} kopyalandı",
    "welcome.launcher.example": "Gerçek kurlar yüklenene kadar örnek kurlar.",
    "welcome.launcher.auto": "Otomatik",
    "welcome.launcher.onDemand": "İsteğe bağlı",
    "welcome.features.heading": "Alışveriş şeklinize göre tasarlandı",
    "welcome.features.inline.title": "Fiyatın hemen yanında",
    "welcome.features.inline.text": "Her fiyat, hiçbir şey açmadan seçtiğiniz para birimlerindeki karşılığını gösterir.",
    "welcome.features.copy.title": "Kopyalamak için tıklayın",
    "welcome.features.copy.text": "Çevrilmiş fiyatı bir sohbete, nota veya tabloya yapıştırın. Deneyin.",
    "welcome.features.always.title": "Her mağaza, sizin seçiminiz",
    "welcome.features.always.text": "Tek bir sayfayı çevirin veya siteyi hatırlamak için her zaman çevirmeyi işaretleyin.",
    "welcome.features.theme.title": "Açık ve koyu sayfalar",
    "welcome.features.theme.text": "Dönüşümler koyu mağazalarda koyu renklere geçer.",
    "welcome.features.rates.title": "Güncelliği konusunda dürüst",
    "welcome.features.rates.text": "Kurların ne zaman alındığını değil, sağlayıcının ne zaman yayımladığını görün.",
    "welcome.features.privacy.title": "Tasarımı gereği gizli",
    "welcome.keyboard.heading": "Tek kısayol, tüm sekmeler",
    "welcome.keyboard.intro": "Dönüşümü herhangi bir sayfadan açıp kapatın. Tuşlara basmayı deneyin.",
    "welcome.keyboard.fast.title": "Hızlı",
    "welcome.keyboard.fast.text": "Tıklama yok, açılır pencere yok.",
    "welcome.keyboard.live.title": "Anında",
    "welcome.keyboard.live.text": "Açık sekmeler hemen güncellenir.",
    "welcome.keyboard.local.title": "Yerel",
    "welcome.keyboard.local.text": "Hiçbir şey tarayıcınızdan çıkmaz.",
    "welcome.keyboard.yours.title": "Sizin",
    "welcome.keyboard.yours.text": "chrome://extensions/shortcuts adresinden değiştirin.",
    "welcome.shops.intro": "Türkiye'nin en büyük mağazaları için yerleşik destek, diğerleri için tek tık.",
    "welcome.shops.all": "Tümü",
    "welcome.shops.marketplace": "Pazaryerleri",
    "welcome.shops.comparison": "Fiyat karşılaştırma",
    "welcome.shops.classifieds": "İlanlar",
    "welcome.shops.anyShop": "Her mağaza",
    "welcome.shop.trendyol": "Ürün kartları, ürün sayfaları, sepet ve siparişler",
    "welcome.shop.hepsiburada": "Arama sonuçları, listeler ve ürün sayfaları",
    "welcome.shop.n11": "Arama, fırsatlar ve ürün sayfaları",
    "welcome.shop.akakce": "Fiyat listesindeki her satıcı teklifi",
    "welcome.shop.sahibinden": "İlanlar, arama sonuçları ve favoriler",
    "welcome.shop.any.title": "Diğer mağazalar",
    "welcome.shop.any": "Sayfayı bir kez veya o sitede her zaman çevirin",
    "welcome.footer.product": "Ürün",
    "welcome.footer.help": "Yardım",
    "welcome.footer.source": "Kaynak kod",
    "welcome.footer.privacy": "Gizlilik",
    "welcome.footer.license": "MIT lisanslı · İzleme yok",
    "conversion.aria": "Dönüştürülen fiyatlar: {prices}. Kopyalamak için etkinleştirin.",
    "conversion.copied": "✓ Kopyalandı",
    "conversion.copyFailed": "Dönüştürülen fiyatlar kopyalanamadı",
    "conversion.copyAnnounce": "Kopyalandı: {prices}",
    "conversion.ratesTitle": "{prices} · kurlar {age}",
    "conversion.fee": "%{fee} kart ücreti dahil",
    "context.convert": "“%s” tutarını Convertili ile çevir",
    "selection.heading": "Seçilen tutar",
    "selection.invalid": "1.234,56 TL gibi bir Türk lirası tutarı seçin.",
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
    return (
      /** @type {'en'|'tr'|'fr'|'ar'} */
      Object.hasOwn(DICTIONARIES, code) ? code : DEFAULT_LOCALE
    );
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

  // src/shared/currencies.js
  var CODE = /^[A-Z]{3}$/;
  var KNOWN = (() => {
    try {
      return new Set(Intl.supportedValuesOf("currency"));
    } catch {
      return null;
    }
  })();
  function isCurrencyCode(value) {
    return typeof value === "string" && CODE.test(value) && value !== "TRY" && (KNOWN?.has(value) ?? true);
  }

  // src/shared/price-parser.js
  var CURRENCY_TOKEN = new RegExp("₺|(?<!\\p{L})(?:[Tt][Ll]|TRY)(?!\\p{L})", "u");
  var PERCENTAGE = /%(?:100|\d{1,2})(?![\d.,])|(?<![\d.,])(?:100|\d{1,2})%(?!\d)/g;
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
    const spaced = String(token).replace(/[^\d.,\s]/g, "").replace(/\s+(?=[.,]\d)/g, "").replace(/\s+/g, " ").trim();
    if (!/\d/.test(spaced)) return null;
    if (spaced.includes(" ") && !/^\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?$/.test(spaced)) return null;
    const value = spaced.replaceAll(" ", "");
    if (value.includes(".") && value.includes(",")) {
      const decimal = value.lastIndexOf(",") > value.lastIndexOf(".") ? "," : ".";
      const index = value.lastIndexOf(decimal);
      const groups = value.slice(0, index).split(decimal === "," ? "." : ",");
      const decimals = value.slice(index + 1);
      if (!isThousandsGrouping(groups) || decimals.length > 3) return null;
      return toFiniteNumber(`${groups.join("")}.${decimals}`);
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
  function parseSchemaPrice(value) {
    const text = String(value ?? "").trim();
    const price = /^\d+\.\d{4,}$/.test(text) ? Number(text) : parseAmountToken(text);
    return price !== null && price > 0 ? price : null;
  }
  function extractPrice(text) {
    const normalized = normalizePriceText(text);
    if (!normalized || normalized.length > MAX_PRICE_TEXT_LENGTH) return null;
    if (!hasCurrencyToken(normalized)) return null;
    const withoutDiscount = normalized.replace(PERCENTAGE, " ");
    if (withoutDiscount.includes("%")) return null;
    const tokens = amountTokens(withoutDiscount);
    if (tokens.length !== 1) return null;
    const parsed = parseAmountToken(tokens[0]);
    if (parsed === null) return null;
    if (parsed < MIN_CONVERTIBLE_PRICE || parsed > MAX_CONVERTIBLE_PRICE) return null;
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
          const price = parseSchemaPrice(rawPrice);
          if (price !== null) {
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

  // src/shared/meta-price.js
  var TRY = /^\s*(?:TRY|TL)\s*$/i;
  function metaContent(document2, property) {
    const meta = document2.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
    return meta?.getAttribute("content") ?? null;
  }
  function findProductPriceFromMeta(document2) {
    const ogCurrency = metaContent(document2, "product:price:currency") ?? metaContent(document2, "og:price:currency");
    const ogPrice = parseSchemaPrice(metaContent(document2, "product:price:amount") ?? metaContent(document2, "og:price:amount"));
    if (ogPrice !== null && TRY.test(ogCurrency ?? "")) {
      const name = metaContent(document2, "og:title") ?? void 0;
      return { price: ogPrice, currency: "TRY", ...name ? { name } : {} };
    }
    for (const element of document2.querySelectorAll('[itemprop="price"]')) {
      const scope = element.closest("[itemscope]") ?? document2.body;
      const currencyElement = scope?.querySelector('[itemprop="priceCurrency"]');
      const currency = currencyElement?.getAttribute("content") ?? currencyElement?.textContent ?? "";
      if (!TRY.test(currency)) continue;
      const price = parseSchemaPrice(element.getAttribute("content") ?? element.textContent);
      if (price === null) continue;
      const product = element.closest('[itemtype*="schema.org/Product"]');
      const name = product?.querySelector('[itemprop="name"]')?.getAttribute("content") ?? product?.querySelector('[itemprop="name"]')?.textContent?.trim();
      return { price, currency: "TRY", ...name ? { name } : {} };
    }
    return null;
  }

  // src/shared/rates.js
  var RATE_STORAGE_KEYS = Object.freeze([
    STORAGE_KEYS.rates,
    STORAGE_KEYS.ratesUpdatedAt,
    STORAGE_KEYS.ratesProviderUpdatedAt,
    STORAGE_KEYS.ratesSource
  ]);
  function finiteOrUndefined(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : void 0;
  }
  function ratesFromStorage(raw = {}) {
    const rates = raw[STORAGE_KEYS.rates];
    const source = raw[STORAGE_KEYS.ratesSource];
    return {
      rates: rates && typeof rates === "object" ? (
        /** @type {Record<string, number>} */
        rates
      ) : {},
      updatedAt: finiteOrUndefined(raw[STORAGE_KEYS.ratesUpdatedAt]),
      providerUpdatedAt: finiteOrUndefined(raw[STORAGE_KEYS.ratesProviderUpdatedAt]),
      source: typeof source === "string" ? source : ""
    };
  }
  function applyRateChanges(current, changes) {
    if (!RATE_STORAGE_KEYS.some((key) => key in changes)) return null;
    const raw = {
      [STORAGE_KEYS.rates]: current.rates,
      [STORAGE_KEYS.ratesUpdatedAt]: current.updatedAt,
      [STORAGE_KEYS.ratesProviderUpdatedAt]: current.providerUpdatedAt,
      [STORAGE_KEYS.ratesSource]: current.source
    };
    for (const key of RATE_STORAGE_KEYS) {
      if (key in changes) raw[key] = changes[key].newValue;
    }
    return ratesFromStorage(raw);
  }
  function ratesPublishedAt(snapshot) {
    return snapshot.providerUpdatedAt ?? snapshot.updatedAt;
  }
  function hasRates(snapshot) {
    return Object.keys(snapshot.rates).length > 0;
  }
  function tryPerUnit(rates, code) {
    if (!isCurrencyCode(code)) return null;
    const rate = rates?.[code];
    return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
  }
  function convertAmount(amount, rates, code, feePercent = 0) {
    const rate = tryPerUnit(rates, code);
    if (rate === null || !Number.isFinite(amount)) return null;
    return amount / rate * (1 + (feePercent > 0 ? feePercent : 0) / 100);
  }
  function isStale(timestamp, now = Date.now(), maxAge = RATE_STALE_MS) {
    return !Number.isFinite(timestamp) || now - Number(timestamp) > maxAge;
  }
  var decimalsByCurrency = /* @__PURE__ */ new Map();
  function currencyDecimals(code) {
    let decimals = decimalsByCurrency.get(code);
    if (decimals === void 0) {
      const { maximumFractionDigits } = new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions();
      decimals = Math.min(maximumFractionDigits, 2);
      decimalsByCurrency.set(code, decimals);
    }
    return decimals;
  }
  function formatMoney(value, locale = "en-US", code = "TRY") {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    const decimals = currencyDecimals(code);
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(value);
  }
  function buildConversions(amount, rates, codes, locale, feePercent = 0) {
    const conversions = [];
    for (const code of codes) {
      const value = convertAmount(amount, rates, code, feePercent);
      if (value !== null) conversions.push({ code, value, formatted: formatMoney(value, locale, code) });
    }
    return conversions;
  }
  function formatFee(feePercent, locale = "en-US") {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(feePercent);
  }
  function joinConversions(conversions, separator) {
    return conversions.map((item) => `${item.formatted} ${item.code}`).join(separator);
  }
  function formatAge(timestamp, now = Date.now(), locale = "en-US", style = "long") {
    if (!Number.isFinite(timestamp)) return "unknown";
    const diff = Math.max(0, now - Number(timestamp));
    const minutes = Math.floor(diff / 6e4);
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style });
    if (minutes < 1) return relative.format(0, "minute");
    if (minutes < 60) return relative.format(-minutes, "minute");
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return relative.format(-hours, "hour");
    const days = Math.floor(hours / 24);
    return relative.format(-days, "day");
  }

  // src/shared/settings.js
  function normalizeFeePercent(value) {
    const number = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
    if (!Number.isFinite(number) || number <= 0) return 0;
    return Math.round(Math.min(number, MAX_FEE_PERCENT) * 10) / 10;
  }
  function settingsFromStorage(raw = {}) {
    const storedCurrencies = raw[STORAGE_KEYS.currencies];
    const requested = Array.isArray(storedCurrencies) ? storedCurrencies.filter(isCurrencyCode) : [];
    const currencies = [...new Set(requested)].slice(0, MAX_CURRENCIES);
    const storedMode = raw[STORAGE_KEYS.displayMode];
    const displayMode = (
      /** @type {DisplayMode} */
      typeof storedMode === "string" && DISPLAY_MODES.includes(storedMode) ? storedMode : DEFAULT_DISPLAY_MODE
    );
    const storedAccent = raw[STORAGE_KEYS.accent];
    const accent = typeof storedAccent === "string" && ACCENTS.includes(storedAccent) ? storedAccent : DEFAULT_ACCENT;
    return {
      enabled: raw[STORAGE_KEYS.enabled] !== false,
      currencies: currencies.length > 0 ? currencies : [...DEFAULT_CURRENCIES],
      displayMode,
      feePercent: normalizeFeePercent(raw[STORAGE_KEYS.feePercent]),
      accent
    };
  }
  function settingsToStorage(settings) {
    return {
      [STORAGE_KEYS.enabled]: settings.enabled !== false,
      [STORAGE_KEYS.currencies]: [...settings.currencies],
      [STORAGE_KEYS.displayMode]: settings.displayMode ?? DEFAULT_DISPLAY_MODE,
      [STORAGE_KEYS.feePercent]: normalizeFeePercent(settings.feePercent),
      [STORAGE_KEYS.accent]: settings.accent ?? DEFAULT_ACCENT,
      [STORAGE_KEYS.settingsVersion]: SETTINGS_VERSION
    };
  }
  var SETTING_KEYS = [
    STORAGE_KEYS.enabled,
    STORAGE_KEYS.currencies,
    STORAGE_KEYS.displayMode,
    STORAGE_KEYS.feePercent,
    STORAGE_KEYS.accent
  ];
  function applySettingsChanges(current, changes) {
    if (!SETTING_KEYS.some((key) => key in changes)) return null;
    const raw = settingsToStorage(current);
    for (const [key, change] of Object.entries(changes)) raw[key] = change.newValue;
    return settingsFromStorage(raw);
  }

  // src/content/clipboard.js
  async function copyToClipboard(document2, text) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    try {
      const textarea = document2.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.cssText = "position:fixed;left:-9999px;top:0";
      document2.body.appendChild(textarea);
      textarea.select();
      const ok = document2.execCommand("copy");
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }

  // src/content/hidden-prices.js
  var COLLAPSED_CLASS = "convertili-collapsed";
  var ON_SCREEN_MARGIN = "200px";
  function isHidden(price) {
    const { defaultView } = price.ownerDocument;
    let box = price;
    while (box.parentElement && defaultView.getComputedStyle(box).display === "contents") box = box.parentElement;
    return box.checkVisibility?.() === false;
  }
  function syncCollapsed(price, conversion) {
    conversion.classList.toggle(COLLAPSED_CLASS, isHidden(price));
  }
  var HiddenPrices = class {
    /** @param {Document} document */
    constructor(document2) {
      this.window = /** @type {Window & typeof globalThis} */
      document2.defaultView;
      this.conversions = /* @__PURE__ */ new Map();
      this.observer = null;
      this.sync = () => {
        for (const [price, conversion] of this.conversions) syncCollapsed(price, conversion);
      };
    }
    /**
     * @param {Element} price
     * @param {Element} conversion
     */
    add(price, conversion) {
      if (this.conversions.size === 0) this.start();
      this.conversions.set(price, conversion);
      syncCollapsed(price, conversion);
      this.observer?.observe(price);
    }
    /** @param {Element} price */
    remove(price) {
      if (!this.conversions.delete(price)) return;
      this.observer?.unobserve(price);
      if (this.conversions.size === 0) this.stop();
    }
    start() {
      this.window.addEventListener("resize", this.sync);
      if (!this.window.IntersectionObserver) return;
      this.observer = new this.window.IntersectionObserver((records) => {
        for (const { target } of records) {
          const conversion = this.conversions.get(target);
          if (conversion) syncCollapsed(target, conversion);
        }
      }, { rootMargin: ON_SCREEN_MARGIN });
    }
    stop() {
      this.conversions.clear();
      this.observer?.disconnect();
      this.observer = null;
      this.window.removeEventListener("resize", this.sync);
    }
  };

  // src/content/ui.js
  var UI_CLASS = "convertili-ui";
  var UI_SELECTOR = `.${UI_CLASS}`;
  var UI_DARK_CLASS = "convertili-ui--dark";
  var ACCENT_CLASSES = ACCENTS.filter((name) => name !== DEFAULT_ACCENT).map(accentClass);
  function accentClass(accent) {
    return `convertili-ui--accent-${accent}`;
  }
  function applyAccent(element, accent = DEFAULT_ACCENT) {
    element.classList.remove(...ACCENT_CLASSES);
    if (accent !== DEFAULT_ACCENT) element.classList.add(accentClass(accent));
  }
  var TAKEOVER_EVENT = "convertili:takeover";
  var COPY_FEEDBACK_MS = 1200;
  var ANNOUNCE_CLEAR_MS = 2500;

  // src/content/selectors.js
  var TRENDYOL_SELECTORS = [
    // Search and category cards (data-testid markup, 2026): the single price,
    // the sale price of a discount, and the basket-promotion price. Crossed-out
    // strikethrough-price and Plus member prices are siblings, not matches.
    '[data-testid="single-price"] [data-testid="price-section"]',
    '[data-testid="discounted-price"] [data-testid="sale-price"]',
    '[data-testid="basket-promo-price-wrapper"] [data-testid="price-value"]',
    // Older product cards and product detail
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
  var HEPSIBURADA_SELECTORS = [
    // Search, category and campaign listings. The crossed-out originalPrice
    // is a sibling, not a match.
    '[data-test-id^="final-price-"]',
    // Product detail buy box: the first child is the effective price; the
    // crossed-out prev-price and the "see earnings" amounts come after it.
    '[data-test-id="default-price"] > div:first-child'
  ];
  var N11_SELECTORS = [
    ".price-area .price-currency",
    // search and category cards
    ".product-card__detail-prices-price",
    // deal cards
    ".price-wrapper .newPrice ins"
    // product page
  ];
  var AKAKCE_SELECTORS = [".pt_v8", ".pt_v9", ".pb_v8"];
  var SAHIBINDEN_SELECTORS = [
    // Listing detail
    ".classifiedPriceValue",
    ".classified-price-wrapper",
    // Search results and favorites. The "Teklif ver" dialog also has a
    // .classified-price-container, but its price is in <b>, not <span>.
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
    hepsiburada: HEPSIBURADA_SELECTORS,
    n11: N11_SELECTORS,
    akakce: AKAKCE_SELECTORS,
    sahibinden: SAHIBINDEN_SELECTORS,
    generic: GENERIC_SELECTORS
  });
  var INTERACTIVE_SELECTOR = 'a, button, [role="button"]';
  var PRICE_BLOCK_SELECTOR = [
    ".price-container",
    ".price-wrapper",
    ".product-price",
    ".classified-price-container",
    // Hepsiburada detail: keep the effective and crossed-out prices together.
    '[data-test-id="default-price"]'
  ].join(", ");
  var COMPACT_CONTAINER_SELECTOR = [
    // Trendyol
    ".product-card",
    ".product-card-wrapper",
    ".favorites-product-list",
    ".price-info-area",
    '[data-testid="product-card"]',
    ".product-card-item",
    // Akakce merchant grid, favorites, and home page product lists
    ".p_w_v9",
    ".pl_v9",
    'ul[id^="Hpl_"]',
    'ul[id^="PL_Hpl_"]',
    // Sahibinden search results: the price column is too narrow for every currency
    "#searchResultsTable",
    // N11 search cards
    "a.product-item",
    // Hepsiburada listings and sponsored carousels (hashed suffixes vary)
    'li[class^="productListContent"]',
    'article[class^="productCard-module_article"]',
    'article[class^="horizontalProductCard-module_article"]'
  ].join(", ");
  var LINKED_PRICE_BLOCKS = {
    // `.ty-plus-price` is a fixed-height, overflow-hidden row: a slot inside it
    // is clipped, so Plus prices place it under the whole Plus price block.
    trendyol: [
      // 2026 cards: below every price row, including the Plus strip.
      '[data-testid="price-div"]',
      ".price-info-area",
      ".sanitized-basket-price-wrapper",
      ".basket-price-display",
      ".sanitized-ty-plus-price-wrapper"
    ],
    akakce: [".pb_v8"]
  };
  function linkedPriceBlock(element, site2) {
    for (const selector of LINKED_PRICE_BLOCKS[site2] ?? []) {
      const block = element.closest(selector);
      if (block) return block;
    }
    return element.closest(PRICE_BLOCK_SELECTOR) ?? element;
  }
  var CHIP_ANCHORS = Object.freeze({
    // The listing price box is a 40px, overflow-hidden add-to-cart control:
    // anything added inside it squeezes the final price out of view.
    hepsiburada: (price) => {
      const box = price.closest('[data-test-id^="add-to-cart-button"]');
      return box && { before: box, floating: false };
    },
    // Cards on the home page and in lists have a fixed height. A card with a line
    // under its price (shipping or a unit price) is full, and one more line
    // pushes that text past the edge. The picture above the title is the only
    // spare room. The title is a <b> on the home page and an <h3> in lists.
    akakce: (price) => {
      const below = price.nextElementSibling;
      if (below?.localName !== "b") return null;
      const title = price.parentElement.querySelector(":scope > b, :scope > h3");
      return title === below ? null : { before: title, floating: true };
    }
  });
  function chipAnchor(element, site2) {
    return CHIP_ANCHORS[site2]?.(element) ?? null;
  }
  var HANGING_OFFERS = Object.freeze({
    akakce: { offers: ".p_w_v9", row: "li", above: ".w_v8 > *" }
  });
  function hangingOffers(slot, site2) {
    const layout = HANGING_OFFERS[site2];
    const offers = layout && slot.closest(layout.offers);
    const row = offers?.closest(layout.row);
    return row ? { offers, above: Array.from(row.querySelectorAll(layout.above)) } : null;
  }
  var CROSSED_OUT_SELECTOR = "del, s, strike";
  var MAX_STRIKE_DEPTH = 3;
  function isCrossedOut(element) {
    if (element.closest(CROSSED_OUT_SELECTOR)) return true;
    const window2 = element.ownerDocument.defaultView;
    for (let node = element, depth = 0; node && depth <= MAX_STRIKE_DEPTH; node = node.parentElement, depth += 1) {
      const style = window2.getComputedStyle(node);
      if (/line-through/.test(style.textDecorationLine || style.textDecoration || "")) return true;
    }
    return false;
  }
  function priceText(element, site2) {
    const copy = (
      /** @type {Element} */
      element.cloneNode(true)
    );
    copy.querySelectorAll(UI_SELECTOR).forEach((node) => node.remove());
    if (site2 === "generic") copy.querySelectorAll(CROSSED_OUT_SELECTOR).forEach((node) => node.remove());
    if (site2 === "akakce" && element.matches(".pt_v8, .pt_v9")) {
      copy.querySelectorAll(":scope > span").forEach((node) => node.remove());
    }
    return copy.textContent ?? "";
  }
  function selectorForSite(site2) {
    return (SELECTORS_BY_SITE[site2] ?? []).join(",");
  }

  // src/content/linked-conversions.js
  var COMPACT_CLASS = "convertili-conversion--compact";
  var TUCKED_CLASS = "convertili-slot--tucked";
  var LinkedConversions = class {
    /**
     * @param {Document} document
     * @param {string} site
     */
    constructor(document2, site2) {
      this.document = document2;
      this.window = /** @type {Window & typeof globalThis} */
      document2.defaultView;
      this.site = site2;
      this.entries = /* @__PURE__ */ new Map();
      this.layer = null;
      this.frame = null;
      this.resizeObserver = null;
      this.intersectionObserver = null;
      this.onScreen = /* @__PURE__ */ new Set();
      this.schedule = () => this.scheduleLayout();
      this.reflow = () => this.resetSlots();
    }
    /**
     * @param {Element} element
     * @param {HTMLButtonElement} button
     * @param {string|null} [fallback] shorter label to use if this one wraps
     *   and the extra line would be clipped by the card
     * @param {Element|null} [before] put the slot right before this element
     *   instead of in the price block
     */
    add(element, button, fallback = null, before = null) {
      const interactive = element.closest(INTERACTIVE_SELECTOR);
      let block = linkedPriceBlock(element, this.site);
      if (!interactive.contains(block)) block = element;
      const slot = this.document.createElement("convertili-slot");
      slot.classList.add(UI_CLASS);
      slot.classList.toggle(COMPACT_CLASS, button.classList.contains(COMPACT_CLASS));
      slot.textContent = button.textContent;
      slot.setAttribute("aria-hidden", "true");
      slot.lang = button.lang;
      slot.dir = button.dir;
      if (before) {
        before.before(slot);
      } else if (block === element && block !== interactive) {
        block.after(slot);
      } else {
        block.appendChild(slot);
      }
      this.ensureLayer();
      button.classList.add("convertili-conversion--linked");
      button.style.setProperty("visibility", "hidden", "important");
      this.layer.appendChild(button);
      this.entries.set(button, { element, slot, fallback, visible: false });
      syncCollapsed(element, slot);
      this.resizeObserver?.observe(slot);
      this.intersectionObserver?.observe(element);
      this.scheduleLayout();
      return slot;
    }
    ensureLayer() {
      if (this.layer?.isConnected) return;
      const layer = this.document.createElement("div");
      layer.classList.add(UI_CLASS, "convertili-layer");
      this.document.body.appendChild(layer);
      this.layer = layer;
      this.window.addEventListener("scroll", this.schedule, true);
      this.window.addEventListener("resize", this.reflow);
      this.document.addEventListener("load", this.schedule, true);
      if (this.window.ResizeObserver) {
        this.resizeObserver = new this.window.ResizeObserver(this.schedule);
        this.resizeObserver.observe(this.document.body);
      }
      if (this.window.IntersectionObserver) {
        this.intersectionObserver = new this.window.IntersectionObserver(
          (records) => {
            for (const record of records) {
              if (record.isIntersecting) this.onScreen.add(record.target);
              else this.onScreen.delete(record.target);
            }
            const changed = new Set(records.map((record) => record.target));
            for (const entry of this.entries.values()) {
              if (changed.has(entry.element)) syncCollapsed(entry.element, entry.slot);
            }
            this.scheduleLayout();
          },
          { rootMargin: ON_SCREEN_MARGIN }
        );
      }
    }
    scheduleLayout() {
      if (!this.layer || this.frame !== null || !this.window.requestAnimationFrame) return;
      this.frame = this.window.requestAnimationFrame(() => {
        this.frame = null;
        this.layout();
      });
    }
    /** @param {Element} element a price */
    isNearViewport(element) {
      return !this.intersectionObserver || this.onScreen.has(element);
    }
    /** A new window width can show other prices and rewrap the text above them. */
    resetSlots() {
      for (const entry of this.entries.values()) {
        syncCollapsed(entry.element, entry.slot);
        entry.slot.classList.remove(TUCKED_CLASS);
      }
      this.scheduleLayout();
    }
    layout() {
      const positions = [];
      const crowded = /* @__PURE__ */ new Map();
      let relayout = false;
      for (const [button, entry] of this.entries) {
        const { element, slot } = entry;
        if (!element.isConnected || !slot.isConnected) {
          this.remove(button);
          button.remove();
          continue;
        }
        if (!this.isNearViewport(element)) {
          positions.push({ button, entry, rect: null, visible: false });
          continue;
        }
        const hanging = hangingOffers(slot, this.site);
        if (hanging && !crowded.has(hanging.offers)) {
          crowded.set(hanging.offers, this.reachesText(hanging));
        }
        const rect = slot.getBoundingClientRect();
        const sourceStyle = this.window.getComputedStyle(element);
        let visible = element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < this.window.innerHeight && rect.right > 0 && rect.left < this.window.innerWidth && sourceStyle.visibility === "visible" && sourceStyle.opacity !== "0" && this.window.getComputedStyle(slot).visibility === "visible";
        let clipped = false;
        for (let parent = slot.parentElement; visible && !clipped && parent; parent = parent.parentElement) {
          const style = this.window.getComputedStyle(parent);
          if (style.opacity === "0" || style.visibility !== "visible") visible = false;
          if (parent === this.document.body || parent === this.document.documentElement) continue;
          const bounds = parent.getBoundingClientRect();
          if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) clipped = true;
          if (/(hidden|clip|auto|scroll)/.test(style.overflowY) && (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1)) clipped = true;
        }
        if (clipped) {
          visible = false;
          if (entry.fallback && this.lineCount(slot) > 1) {
            this.useFallback(button, entry);
            relayout = true;
          }
        }
        if (visible && this.document.elementsFromPoint) {
          const x = Math.max(0, Math.min(this.window.innerWidth - 1, rect.left + rect.width / 2));
          const y = Math.max(0, Math.min(this.window.innerHeight - 1, rect.top + rect.height / 2));
          const target = this.document.elementsFromPoint(x, y).find((node) => !this.layer.contains(node));
          const link = slot.closest(INTERACTIVE_SELECTOR);
          visible = Boolean(target && link && (link.contains(target) || target.contains(link)));
        }
        positions.push({ button, entry, rect, visible });
      }
      for (const { button, entry, rect, visible } of positions) {
        if (!rect) {
          if (entry.visible) button.style.setProperty("visibility", "hidden", "important");
          entry.visible = false;
          continue;
        }
        entry.visible = visible;
        button.style.setProperty("visibility", visible ? "visible" : "hidden", "important");
        button.style.setProperty("left", `${rect.left}px`, "important");
        button.style.setProperty("top", `${rect.top}px`, "important");
        button.style.setProperty("width", `${rect.width}px`, "important");
        button.style.setProperty("height", `${rect.height}px`, "important");
      }
      for (const [offers, reached] of crowded) {
        if (reached && this.makeRoom(offers)) relayout = true;
      }
      if (relayout) this.scheduleLayout();
    }
    /**
     * @param {{ offers: Element, above: Element[] }} hanging
     * @returns {boolean} whether the offers run into the text above them
     */
    reachesText({ offers, above }) {
      const { top } = offers.getBoundingClientRect();
      return above.some((node) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > top && this.window.getComputedStyle(node).position === "static";
      });
    }
    /**
     * Shorten labels that wrapped; if there are none, take the slots out of the
     * flow. The whole row changes together, so its prices stay level.
     *
     * @param {Element} offers
     * @returns {boolean} whether anything changed
     */
    makeRoom(offers) {
      const row = Array.from(this.entries).filter(([, { slot }]) => offers.contains(slot));
      const wrapped = row.filter(([, { slot, fallback }]) => fallback && this.lineCount(slot) > 1);
      if (wrapped.length > 0) {
        for (const [button, entry] of wrapped) this.useFallback(button, entry);
        return true;
      }
      const inFlow = row.filter(([, { slot }]) => !slot.classList.contains(TUCKED_CLASS));
      for (const [, { slot }] of inFlow) slot.classList.add(TUCKED_CLASS);
      return inFlow.length > 0;
    }
    /** @param {Element} slot */
    lineCount(slot) {
      const range = this.document.createRange();
      range.selectNodeContents(slot);
      return new Set(Array.from(range.getClientRects(), (line) => Math.round(line.top))).size;
    }
    /**
     * @param {HTMLButtonElement} button
     * @param {LinkedEntry} entry
     */
    useFallback(button, entry) {
      const text = entry.fallback;
      entry.fallback = null;
      entry.slot.classList.add(COMPACT_CLASS);
      entry.slot.textContent = text;
      button.classList.add(COMPACT_CLASS);
      button.dataset.convertiliLabel = text;
      button.textContent = text;
    }
    /** @param {HTMLButtonElement} button */
    isConnected(button) {
      const entry = this.entries.get(button);
      return !entry || entry.element.isConnected && entry.slot.isConnected;
    }
    /** @param {HTMLButtonElement} button */
    remove(button) {
      const entry = this.entries.get(button);
      if (!entry) return;
      this.resizeObserver?.unobserve(entry.slot);
      this.intersectionObserver?.unobserve(entry.element);
      this.onScreen.delete(entry.element);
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
      this.intersectionObserver?.disconnect();
      this.intersectionObserver = null;
      this.onScreen.clear();
      this.window.removeEventListener("scroll", this.schedule, true);
      this.window.removeEventListener("resize", this.reflow);
      this.document.removeEventListener("load", this.schedule, true);
    }
  };

  // src/content/theme.js
  var DARK_LUMINANCE = 0.18;
  var OPAQUE_ALPHA = 0.5;
  function parseColor(value) {
    const match = /^rgba?\(([^)]+)\)$/.exec(String(value).trim());
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return null;
    return [parts[0], parts[1], parts[2], parts[3] ?? 1];
  }
  function relativeLuminance([red, green, blue]) {
    const [r, g, b] = [red, green, blue].map((channel) => {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function isDarkSurface(element, cache) {
    const window2 = element.ownerDocument.defaultView;
    const visited = [];
    let dark = false;
    for (let node = element; node; node = node.parentElement) {
      if (cache?.has(node)) {
        dark = cache.get(node);
        break;
      }
      visited.push(node);
      const color = parseColor(window2.getComputedStyle(node).backgroundColor);
      if (color && color[3] >= OPAQUE_ALPHA) {
        dark = relativeLuminance(color) < DARK_LUMINANCE;
        break;
      }
    }
    for (const node of visited) cache?.set(node, dark);
    return dark;
  }

  // src/content/text-prices.js
  var IGNORED = [
    "script",
    "style",
    "noscript",
    "template",
    "textarea",
    "input",
    "select",
    "option",
    "code",
    "pre",
    "svg",
    "[contenteditable]",
    "[hidden]",
    '[aria-hidden="true"]',
    "head",
    "title",
    UI_SELECTOR
  ].join(", ");
  var MAX_PRICE_TEXT = 60;
  var MAX_RAW_TEXT = 1e3;
  var MAX_CLIMB = 3;
  function findTextPriceElements(document2, { site: site2 = "generic", limit = 200 } = {}) {
    if (!document2.body) return [];
    const window2 = document2.defaultView;
    const walker = document2.createTreeWalker(document2.body, window2.NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => CURRENCY_TOKEN.test(node.nodeValue ?? "") ? window2.NodeFilter.FILTER_ACCEPT : window2.NodeFilter.FILTER_SKIP
    });
    const found = /* @__PURE__ */ new Set();
    for (let node = walker.nextNode(); node && found.size < limit; node = walker.nextNode()) {
      let element = node.parentElement;
      if (!element || element.closest(IGNORED)) continue;
      for (let depth = 0; element && depth <= MAX_CLIMB; depth += 1, element = element.parentElement) {
        if (element.textContent.length > MAX_RAW_TEXT) break;
        const text = normalizePriceText(priceText(element, site2));
        if (text.length > MAX_PRICE_TEXT) break;
        if (extractPrice(text) !== null) {
          if (!shouldSkipPrice(text, site2) && !isCrossedOut(element)) found.add(element);
          break;
        }
      }
    }
    return [...found].filter((element) => ![...found].some((other) => other !== element && element.contains(other)));
  }

  // src/content/converter.js
  var LIVE_REGION_SELECTOR = "[data-convertili-live]";
  var FLOATING_CLASS = "convertili-floating";
  var PriceConverter = class {
    /**
     * @param {{
     *   document: Document,
     *   site: string,
     *   settings: { enabled: boolean, currencies: string[], displayMode?: string, feePercent?: number, accent?: string },
     *   rates: Record<string, number>,
     *   ratesPublishedAt?: number,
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
      this.ratesPublishedAt = options.ratesPublishedAt;
      this.i18n = createTranslator(options.locale ?? "en-US");
      this.locale = this.i18n.locale;
      this.rtl = this.i18n.rtl;
      this.t = this.i18n.t;
      this.copyText = options.copyText ?? ((text) => copyToClipboard(this.document, text));
      this.now = options.now ?? (() => Date.now());
      this.selector = selectorForSite(this.site);
      this.active = false;
      this.states = /* @__PURE__ */ new Map();
      this.spans = /* @__PURE__ */ new Set();
      this.linked = new LinkedConversions(this.document, this.site);
      this.hidden = new HiddenPrices(this.document);
      this.liveRegion = null;
      this.liveTimer = null;
      this.copyTimers = /* @__PURE__ */ new WeakMap();
      this.surfaces = /* @__PURE__ */ new Map();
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
    /**
     * @param {{ enabled: boolean, currencies: string[], displayMode?: string, feePercent?: number, accent?: string }} settings
     */
    setSettings(settings) {
      const prev = this.settings;
      this.settings = settings;
      if (!this.active) return;
      for (const span of this.spans) applyAccent(span, settings.accent);
      const same = prev && prev.enabled === settings.enabled && prev.displayMode === settings.displayMode && (prev.feePercent ?? 0) === (settings.feePercent ?? 0) && prev.currencies.length === settings.currencies.length && prev.currencies.every((code, index) => code === settings.currencies[index]);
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
      const same = this.ratesPublishedAt === updatedAt && prevKeys.length === nextKeys.length && nextKeys.every((key) => prevRates[key] === nextRates[key]);
      this.rates = nextRates;
      this.ratesPublishedAt = updatedAt;
      if (this.active && !same) this.rerender();
    }
    /**
     * Scan the document and upsert conversions. Safe to call repeatedly.
     * @returns {number} number of conversions currently rendered
     */
    scan() {
      if (!this.active) return this.spans.size;
      if (!this.selector || this.settings.currencies.length === 0) return this.spans.size;
      this.surfaces = /* @__PURE__ */ new Map();
      const candidates = this.candidates();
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
      this.hidden.sync();
      this.linked.scheduleLayout();
      return this.spans.size;
    }
    /**
     * Elements to convert: the site's price selectors, plus, on generic pages
     * where none of them holds a TL price, prices found in the page text.
     *
     * @returns {Element[]}
     */
    candidates() {
      const all = Array.from(this.document.querySelectorAll(this.selector));
      if (this.site !== "generic") return all;
      const matched = all.filter((element) => !isCrossedOut(element));
      const holdsPrice = matched.some((element) => !this.hasMatchedDescendant(element) && extractPrice(normalizePriceText(priceText(element, this.site))) !== null);
      return holdsPrice ? matched : [...matched, ...findTextPriceElements(this.document, { site: this.site })];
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
      const conversions = buildConversions(
        price,
        this.rates,
        this.settings.currencies,
        this.locale,
        this.settings.feePercent ?? 0
      );
      if (conversions.length === 0) return;
      this.insert(element, text, conversions);
    }
    /**
     * @param {Element} element
     * @param {string} text
     * @param {{ code: string, value: number, formatted: string }[]} conversions
     */
    insert(element, text, conversions) {
      const { before = null, floating = false } = chipAnchor(element, this.site) ?? {};
      const interactive = (before?.parentElement ?? element).closest(INTERACTIVE_SELECTOR);
      const anchor = before ?? interactive ?? element.closest(PRICE_BLOCK_SELECTOR) ?? element;
      if (!anchor.parentNode) return;
      const compact = floating || this.settings.displayMode !== "full" && Boolean(element.closest(COMPACT_CONTAINER_SELECTOR));
      const label = joinConversions(conversions, " | ");
      const button = this.document.createElement("button");
      button.type = "button";
      button.classList.add(UI_CLASS, "convertili-conversion");
      button.classList.toggle("convertili-conversion--compact", compact);
      button.classList.toggle(UI_DARK_CLASS, isDarkSurface(element, this.surfaces));
      applyAccent(button, this.settings.accent);
      button.dataset.convertiliLabel = this.displayText(conversions, compact);
      button.textContent = button.dataset.convertiliLabel;
      button.lang = this.locale;
      button.dir = this.rtl ? "rtl" : "ltr";
      button.setAttribute("aria-label", this.withFee(this.t("conversion.aria", { prices: label })));
      button.title = this.titleFor(label);
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        void this.handleCopy(button, conversions);
      });
      if (interactive) {
        const summary = this.displayText(conversions, true);
        const fallback = summary === button.dataset.convertiliLabel ? null : summary;
        const slot = this.linked.add(element, button, fallback, before);
        slot.classList.toggle(FLOATING_CLASS, floating);
      } else if (before) {
        button.classList.toggle(FLOATING_CLASS, floating);
        before.before(button);
      } else {
        anchor.after(button);
      }
      if (!interactive) this.hidden.add(element, button);
      this.states.set(element, { text, span: button });
      this.spans.add(button);
    }
    /**
     * @param {{ formatted: string, code: string }[]} conversions
     * @param {boolean} compact
     */
    displayText(conversions, compact) {
      if (!compact || conversions.length === 1) return `(≈ ${joinConversions(conversions, " · ")})`;
      const [first] = conversions;
      return `(≈ ${first.formatted} ${first.code} +${conversions.length - 1})`;
    }
    /**
     * @param {string} label
     */
    titleFor(label) {
      if (!Number.isFinite(this.ratesPublishedAt)) return this.withFee(label);
      return this.withFee(this.t("conversion.ratesTitle", {
        prices: label,
        age: formatAge(this.ratesPublishedAt, this.now(), this.locale)
      }));
    }
    /**
     * Say when a card fee is included, so a marked-up amount is never mistaken
     * for the plain rate.
     *
     * @param {string} text
     */
    withFee(text) {
      const fee = this.settings.feePercent ?? 0;
      return fee > 0 ? `${text} · ${this.t("conversion.fee", { fee: formatFee(fee, this.locale) })}` : text;
    }
    /**
     * @param {HTMLButtonElement} button
     * @param {{ code: string, value: number, formatted: string }[]} conversions
     */
    async handleCopy(button, conversions) {
      const text = joinConversions(conversions, " | ");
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
      }, COPY_FEEDBACK_MS);
      this.copyTimers.set(button, timer);
    }
    ensureLiveRegion() {
      if (this.liveRegion?.isConnected) return;
      const existing = this.document.querySelector(LIVE_REGION_SELECTOR);
      if (existing) {
        this.liveRegion = existing;
        return;
      }
      const region = this.document.createElement("div");
      region.classList.add(UI_CLASS, "convertili-sr-only");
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
      }, ANNOUNCE_CLEAR_MS);
    }
    /**
     * @param {Element} element
     */
    removeState(element) {
      const state = this.states.get(element);
      if (!state) return;
      this.linked.remove(state.span);
      this.hidden.remove(element);
      state.span.remove();
      this.spans.delete(state.span);
      this.states.delete(element);
    }
    removeAll() {
      this.linked.destroy();
      this.hidden.stop();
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
      this.copyText = options.copyText ?? ((text) => copyToClipboard(this.document, text));
      this.element = null;
      this.live = null;
      this.copyTimer = null;
      this.onDismiss = null;
    }
    /**
     * Show the panel. With conversions it lists them with a copy button; with
     * only a note it shows the message (e.g. an unreadable right-click
     * selection).
     *
     * @param {{
     *   product: { price: number, name?: string }|null,
     *   conversions: { code: string, formatted: string }[],
     *   heading?: string,
     *   original?: string,
     *   note?: string,
     *   accent?: string,
     *   onDismiss?: () => void,
     * }} options
     */
    render({ product, conversions, heading, original, note = "", accent, onDismiss }) {
      this.remove();
      this.onDismiss = onDismiss ?? null;
      const hasValues = Boolean(product) && conversions.length > 0;
      if (!hasValues && !note) return null;
      const el = (tag, options, children) => createElement(this.document, tag, options, children);
      const title = heading ?? this.t("jsonld.heading");
      const close = el("button", {
        className: "convertili-jsonld-close",
        text: "×",
        attrs: { type: "button", "aria-label": this.t("jsonld.close") }
      });
      close.addEventListener("click", () => {
        this.remove();
        this.onDismiss?.();
      });
      const live = el("span", {
        className: "convertili-sr-only",
        attrs: { role: "status", "aria-live": "polite" }
      });
      const body = [];
      if (hasValues) {
        const copy = el("button", {
          className: "convertili-jsonld-copy",
          text: this.t("jsonld.copy"),
          attrs: { type: "button" }
        });
        copy.addEventListener("click", () => void this.handleCopy(copy, conversions));
        body.push(
          ...product.name ? [el("p", { className: "convertili-jsonld-name", text: product.name })] : [],
          el("p", {
            className: "convertili-jsonld-original",
            text: original ?? `${formatMoney(product.price, this.locale)} TL`
          }),
          el("p", { className: "convertili-jsonld-values", text: joinConversions(conversions, " · ") }),
          ...note ? [el("p", { className: "convertili-jsonld-note", text: note })] : [],
          copy
        );
      } else {
        body.push(el("p", { className: "convertili-jsonld-note convertili-jsonld-message", text: note }));
      }
      const aside = el(
        "aside",
        {
          className: [
            UI_CLASS,
            "convertili-jsonld-panel",
            isDarkSurface(this.document.body) ? UI_DARK_CLASS : ""
          ].join(" ").trim(),
          attrs: { "aria-label": title, lang: this.locale, dir: this.rtl ? "rtl" : "ltr" }
        },
        [
          el("div", { className: "convertili-jsonld-header" }, [
            el("span", { className: "convertili-jsonld-title", text: title }),
            close
          ]),
          ...body,
          live
        ]
      );
      applyAccent(aside, accent);
      this.document.body.append(aside);
      this.element = aside;
      this.live = live;
      return aside;
    }
    /**
     * @param {HTMLButtonElement} button
     * @param {{ code: string, formatted: string }[]} conversions
     */
    async handleCopy(button, conversions) {
      const text = joinConversions(conversions, " | ");
      const copied = await this.copyText(text);
      if (this.live) {
        this.live.textContent = copied ? this.t("conversion.copyAnnounce", { prices: text }) : this.t("jsonld.copyFailed");
      }
      if (!copied) return;
      if (this.copyTimer) clearTimeout(this.copyTimer);
      button.textContent = this.t("jsonld.copied");
      this.copyTimer = setTimeout(() => {
        if (button.isConnected) button.textContent = this.t("jsonld.copy");
      }, COPY_FEEDBACK_MS);
    }
    remove() {
      if (this.copyTimer) {
        clearTimeout(this.copyTimer);
        this.copyTimer = null;
      }
      this.element?.remove();
      this.element = null;
      this.live = null;
    }
  };

  // src/content/runtime.js
  function isContextInvalidated(error) {
    return /context invalidated/i.test(error instanceof Error ? error.message : "");
  }
  async function startContent(siteId) {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => startContent(siteId), { once: true });
      return;
    }
    const selector = selectorForSite(siteId);
    if (!selector) return;
    let settings = settingsFromStorage({});
    let snapshot = ratesFromStorage({});
    let dismissedProduct = "";
    let jsonLdSignature = "";
    let observer = null;
    let scanTimer = null;
    let scanDeadline = 0;
    let ratesRequest = null;
    let applyScheduled = false;
    let visibleScanPending = false;
    let stopped = false;
    let stop = () => {
    };
    document.dispatchEvent(new document.defaultView.CustomEvent(TAKEOVER_EVENT));
    for (const node of document.querySelectorAll(UI_SELECTOR)) node.remove();
    document.addEventListener(TAKEOVER_EVENT, () => {
      stopped = true;
      stop();
    }, { once: true });
    const i18n = createTranslator(detectLocale());
    const locale = i18n.locale;
    try {
      const [sync, local] = await Promise.all([
        chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
        chrome.storage.local.get([...RATE_STORAGE_KEYS])
      ]);
      settings = settingsFromStorage(sync);
      snapshot = ratesFromStorage(local);
    } catch (error) {
      if (!isContextInvalidated(error)) console.warn("Convertili: could not load settings", error);
    }
    if (stopped) return;
    const converter = new PriceConverter({
      document,
      site: siteId,
      settings,
      rates: snapshot.rates,
      ratesPublishedAt: ratesPublishedAt(snapshot),
      locale
    });
    const jsonLdPanel = new JsonLdPanel({ document, translator: i18n });
    stop = () => {
      stopObserver();
      converter.disable();
      hideJsonLdPanel();
    };
    apply();
    installStorageListener();
    installMessageListener();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !converter.active || !visibleScanPending) return;
      visibleScanPending = false;
      scheduleScan();
    });
    function installMessageListener() {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (stopped || message?.type !== MESSAGES.siteStatus) return false;
        sendResponse({
          ok: true,
          site: siteId,
          enabled: settings.enabled,
          active: converter.active,
          candidates: document.querySelectorAll(selector).length,
          conversions: converter.conversionCount,
          fallbackPanel: Boolean(jsonLdPanel.element?.isConnected)
        });
        return false;
      });
    }
    function apply() {
      if (stopped) return;
      converter.setSettings(settings);
      if (settings.enabled && settings.currencies.length > 0) {
        if (!converter.active) converter.enable();
        startObserver();
        if (!hasRates(snapshot) || isStale(snapshot.updatedAt)) {
          void requestRates();
        }
      } else {
        stopObserver();
        converter.disable();
      }
      updateJsonLdFallback();
    }
    function hideJsonLdPanel() {
      jsonLdPanel.remove();
      jsonLdSignature = "";
    }
    function updateJsonLdFallback() {
      if (!converter.active || converter.conversionCount > 0) return hideJsonLdPanel();
      const product = findProductPriceFromJsonLd(document) ?? findProductPriceFromMeta(document);
      if (!product) return hideJsonLdPanel();
      const conversions = buildConversions(
        product.price,
        snapshot.rates,
        settings.currencies,
        locale,
        settings.feePercent
      );
      if (conversions.length === 0) return hideJsonLdPanel();
      const productKey = JSON.stringify([product.price, product.name ?? ""]);
      if (dismissedProduct === productKey) return hideJsonLdPanel();
      const signature = JSON.stringify({
        price: product.price,
        name: product.name ?? "",
        conversions,
        accent: settings.accent
      });
      if (jsonLdSignature === signature && jsonLdPanel.element?.isConnected) return;
      jsonLdSignature = signature;
      jsonLdPanel.render({
        product,
        conversions,
        note: settings.feePercent > 0 ? i18n.t("conversion.fee", { fee: formatFee(settings.feePercent, locale) }) : "",
        accent: settings.accent,
        onDismiss: () => {
          dismissedProduct = productKey;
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
        const element = mutation.target.nodeType === Node.ELEMENT_NODE ? (
          /** @type {Element} */
          mutation.target
        ) : mutation.target.parentElement;
        return !element?.closest(UI_SELECTOR);
      });
      if (hostMutations.length === 0) return;
      converter.linked.scheduleLayout();
      for (const [tracked, state] of converter.states) {
        if (!tracked.isConnected || !state.span.isConnected || !converter.linked.isConnected(state.span)) {
          scheduleScan();
          return;
        }
      }
      for (const mutation of hostMutations) {
        if (mutation.type === "attributes") {
          const target = (
            /** @type {Element} */
            mutation.target
          );
          if (converter.states.has(target) || isPriceNode(target)) {
            scheduleScan();
            return;
          }
          continue;
        }
        if (mutation.type === "characterData") {
          const element = mutation.target.parentElement;
          if (element && isPriceNode(element)) {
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
          if (element.closest(UI_SELECTOR)) continue;
          if (isPriceNode(element)) {
            scheduleScan();
            return;
          }
        }
      }
    }
    function isPriceNode(element) {
      return Boolean(element.closest(selector) || element.querySelector(selector));
    }
    function scheduleScan() {
      const now = Date.now();
      if (scanTimer) clearTimeout(scanTimer);
      else scanDeadline = now + SCAN_MAX_WAIT_MS;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (!converter.active) return;
        if (document.hidden) {
          visibleScanPending = true;
          return;
        }
        converter.scan();
        updateJsonLdFallback();
      }, Math.max(0, Math.min(SCAN_DEBOUNCE_MS, scanDeadline - now)));
    }
    function installStorageListener() {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === "local") {
          const next2 = applyRateChanges(snapshot, changes);
          if (next2) setSnapshot(next2);
          return;
        }
        if (areaName !== "sync") return;
        const next = applySettingsChanges(settings, changes);
        if (!next) return;
        settings = next;
        if (applyScheduled) return;
        applyScheduled = true;
        queueMicrotask(() => {
          applyScheduled = false;
          apply();
        });
      });
    }
    function setSnapshot(next) {
      snapshot = next;
      converter.setRates(snapshot.rates, ratesPublishedAt(snapshot));
      updateJsonLdFallback();
    }
    async function requestRates() {
      if (ratesRequest) return ratesRequest;
      ratesRequest = (async () => {
        try {
          const response = await chrome.runtime.sendMessage({ type: MESSAGES.ensureRates });
          if (response?.ok) {
            const next = ratesFromStorage(await chrome.storage.local.get([...RATE_STORAGE_KEYS]));
            if (hasRates(next)) setSnapshot(next);
          }
        } catch (error) {
          if (!isContextInvalidated(error)) console.warn("Convertili: could not refresh rates", error);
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
