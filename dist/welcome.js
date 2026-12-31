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
  var RATE_FRESHNESS_LOW = 0.25;
  var RATE_SOURCE = "open.er-api.com";
  var FALLBACK_RATE_SOURCE = "currency-api (jsDelivr)";
  var RATE_CREDITS = Object.freeze({
    [RATE_SOURCE]: { name: "Exchange Rate API", url: "https://www.exchangerate-api.com" },
    [FALLBACK_RATE_SOURCE]: { name: "currency-api", url: "https://github.com/fawazahmed0/exchange-api" }
  });
  var DEFAULT_CURRENCIES = Object.freeze(["EUR", "USD", "TND"]);
  var REFERENCE_CURRENCIES = DEFAULT_CURRENCIES;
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
  var COMMAND_TOGGLE = "toggle-conversion";
  var PROJECT_URL = "https://github.com/zolixar/convertili";
  var PRIVACY_URL = `${PROJECT_URL}/blob/main/PRIVACY.md`;
  var REPORT_ISSUE_URL = `${PROJECT_URL}/issues/new?template=broken-page.md`;
  var MESSAGES = Object.freeze({
    ensureRates: "rates:ensure",
    refreshRates: "rates:refresh",
    siteStatus: "site:status"
  });

  // src/shared/dom.js
  function localizeDocument(root, t2) {
    for (const node of root.querySelectorAll("[data-i18n]")) {
      node.textContent = t2(
        /** @type {HTMLElement} */
        node.dataset.i18n
      );
    }
    for (const node of root.querySelectorAll("[data-i18n-aria-label]")) {
      node.setAttribute("aria-label", t2(
        /** @type {HTMLElement} */
        node.dataset.i18nAriaLabel
      ));
    }
    for (const node of root.querySelectorAll("[data-i18n-title]")) {
      node.setAttribute("title", t2(
        /** @type {HTMLElement} */
        node.dataset.i18nTitle
      ));
    }
    for (const node of root.querySelectorAll("[data-i18n-placeholder]")) {
      node.setAttribute("placeholder", t2(
        /** @type {HTMLElement} */
        node.dataset.i18nPlaceholder
      ));
    }
  }
  function createElement(document2, tagName, options = {}, children = []) {
    const { className, text, attrs = {} } = options;
    const element = document2.createElement(tagName);
    if (className) element.className = className;
    if (text !== void 0) element.textContent = text;
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    element.append(...children);
    return element;
  }

  // src/shared/glass-ring.js
  var SVG = "http://www.w3.org/2000/svg";
  var count = 0;
  function createGlassRing(document2, { size, stroke, small = false }) {
    const id = `glass-ring-${count += 1}`;
    const centre = size / 2;
    const radius = centre - stroke * 1.15;
    const groove = stroke * 1.18;
    const hubInset = centre - (radius - groove / 2 - stroke * 0.22);
    const cap = stroke / 2 / (2 * Math.PI * radius) * 100;
    const round = (value) => String(Math.round(value * 100) / 100);
    const node = (tag, attrs, children = []) => {
      const element2 = document2.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attrs)) {
        element2.setAttribute(name, typeof value === "number" ? round(value) : value);
      }
      element2.append(...children);
      return element2;
    };
    const gradient = (name, [x1, y1, x2, y2], stops) => node("linearGradient", {
      id: `${id}-${name}`,
      gradientUnits: "userSpaceOnUse",
      x1: x1 * size,
      y1: y1 * size,
      x2: x2 * size,
      y2: y2 * size
    }, stops.map(([offset, className]) => node("stop", { offset, class: `glass-ring__${className}` })));
    const paint = (name) => `url(#${id}-${name})`;
    const circle = (r, attrs) => node("circle", { cx: centre, cy: centre, r, fill: "none", ...attrs });
    const start = cap / 100 * 2 * Math.PI;
    const arc = (r, attrs) => {
      const x = Math.sin(start) * r;
      const y = -Math.cos(start) * r;
      const half = (toX, toY) => `A${round(r)} ${round(r)} 0 0 1 ${round(centre + toX)} ${round(centre + toY)}`;
      return node("path", {
        d: `M${round(centre + x)} ${round(centre + y)}${half(-x, -y)}${half(x, y)}`,
        pathLength: "100",
        fill: "none",
        "stroke-linecap": "round",
        ...attrs,
        class: `glass-ring__arc ${attrs.class ?? ""}`.trim()
      });
    };
    const svg = node("svg", { viewBox: `0 0 ${size} ${size}`, class: "glass-ring__drawing" }, [
      node("defs", {}, [
        gradient("groove", [0.5, 0, 0.5, 1], [["0", "groove-top"], ["1", "groove-bottom"]]),
        gradient("tube", [0.12, 0.08, 0.88, 0.92], [["0", "high"], ["1", "low"]]),
        gradient("shine", [0.19, 0.08, 0.81, 0.92], [
          ["0", "bright"],
          [".45", "soft"],
          [".78", "shade"],
          ["1", "back"]
        ]),
        node("filter", { id: `${id}-cast`, x: "-30%", y: "-30%", width: "160%", height: "160%" }, [
          node("feGaussianBlur", { stdDeviation: stroke * 0.24 }),
          node("feOffset", { dy: stroke * 0.18 })
        ])
      ]),
      circle(radius, { stroke: paint("groove"), "stroke-width": groove }),
      circle(radius - groove / 2, { class: "glass-ring__line", "stroke-width": 0.8 }),
      circle(radius + groove / 2, { class: "glass-ring__rim", "stroke-width": 0.9 }),
      node("g", { class: "glass-ring__tube" }, [
        arc(radius, { class: "glass-ring__cast", "stroke-width": stroke * 0.92, filter: paint("cast") }),
        arc(radius, { stroke: paint("tube"), "stroke-width": stroke, "stroke-opacity": ".92" }),
        arc(radius, { stroke: paint("shine"), "stroke-width": stroke * 0.54 }),
        arc(radius + stroke * 0.3, { stroke: paint("shine"), "stroke-width": Math.max(0.6, stroke * 0.07) })
      ])
    ]);
    const hub = createElement(document2, "span", { className: "glass-ring__hub" });
    hub.style.inset = `${round(hubInset / size * 100)}%`;
    const element = createElement(document2, "span", {
      className: `glass-ring${small ? " glass-ring--small" : ""}`,
      attrs: { "aria-hidden": "true", "data-empty": "" }
    });
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.append(svg, hub);
    return {
      element,
      hub,
      set(share, tone = "success") {
        const filled = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
        element.toggleAttribute("data-empty", filled === 0);
        element.dataset.tone = tone;
        element.style.setProperty("--_rest", round(100 - Math.max(0.01, filled * 100 - 2 * cap)));
      }
    };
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
  var displayNames = /* @__PURE__ */ new Map();
  function currencyName(code, locale2) {
    if (!displayNames.has(locale2)) {
      try {
        displayNames.set(locale2, new Intl.DisplayNames([locale2], { type: "currency" }));
      } catch {
        displayNames.set(locale2, null);
      }
    }
    try {
      return displayNames.get(locale2)?.of(code) ?? code;
    } catch {
      return code;
    }
  }
  function currencySymbol(code, locale2) {
    if (CURRENCY_SYMBOLS[code]) return CURRENCY_SYMBOLS[code];
    try {
      const symbol = new Intl.NumberFormat(locale2, {
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol"
      }).formatToParts(0).find((part) => part.type === "currency")?.value;
      return symbol && symbol !== code ? symbol : "";
    } catch {
      return "";
    }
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
  function ratesPublishedAt(snapshot2) {
    return snapshot2.providerUpdatedAt ?? snapshot2.updatedAt;
  }
  function rateCredit(snapshot2) {
    return RATE_CREDITS[snapshot2.source] ?? RATE_CREDITS[RATE_SOURCE];
  }
  function hasRates(snapshot2) {
    return Object.keys(snapshot2.rates).length > 0;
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
  function crossRate(rates, from, to) {
    const fromRate = tryPerUnit(rates, from);
    const toRate = tryPerUnit(rates, to);
    if (fromRate === null || toRate === null) return null;
    return fromRate / toRate;
  }
  function freshnessLeft(snapshot2, now = Date.now()) {
    const left = (timestamp, maxAge) => Number.isFinite(timestamp) ? 1 - (now - Number(timestamp)) / maxAge : 0;
    return Math.min(1, Math.max(0, Math.min(
      left(snapshot2.updatedAt, RATE_STALE_MS),
      left(ratesPublishedAt(snapshot2), RATE_PROVIDER_STALE_MS)
    )));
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
  function formatMoney(value, locale2 = "en-US", code = "TRY") {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    const decimals = currencyDecimals(code);
    return new Intl.NumberFormat(locale2, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(value);
  }
  function buildConversions(amount, rates, codes, locale2, feePercent = 0) {
    const conversions = [];
    for (const code of codes) {
      const value = convertAmount(amount, rates, code, feePercent);
      if (value !== null) conversions.push({ code, value, formatted: formatMoney(value, locale2, code) });
    }
    return conversions;
  }
  function joinConversions(conversions, separator) {
    return conversions.map((item) => `${item.formatted} ${item.code}`).join(separator);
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
  function formatShortAge(timestamp, now = Date.now(), locale2 = "en-US") {
    if (!Number.isFinite(timestamp)) return "";
    const minutes = Math.floor(Math.max(0, now - Number(timestamp)) / 6e4);
    const [value, unit] = minutes < 60 ? [minutes, "minute"] : minutes < 24 * 60 ? [Math.floor(minutes / 60), "hour"] : [Math.floor(minutes / (24 * 60)), "day"];
    return new Intl.NumberFormat(locale2, { style: "unit", unit, unitDisplay: "narrow" }).format(value);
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
  function settingsToStorage(settings2) {
    return {
      [STORAGE_KEYS.enabled]: settings2.enabled !== false,
      [STORAGE_KEYS.currencies]: [...settings2.currencies],
      [STORAGE_KEYS.displayMode]: settings2.displayMode ?? DEFAULT_DISPLAY_MODE,
      [STORAGE_KEYS.feePercent]: normalizeFeePercent(settings2.feePercent),
      [STORAGE_KEYS.accent]: settings2.accent ?? DEFAULT_ACCENT,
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

  // src/content/ui.js
  var UI_CLASS = "convertili-ui";
  var UI_SELECTOR = `.${UI_CLASS}`;
  var UI_DARK_CLASS = "convertili-ui--dark";
  var UI_AUTO_CLASS = "convertili-ui--auto";
  var ACCENT_CLASSES = ACCENTS.filter((name) => name !== DEFAULT_ACCENT).map(accentClass);
  function accentClass(accent) {
    return `convertili-ui--accent-${accent}`;
  }
  function applyAccent(element, accent = DEFAULT_ACCENT) {
    element.classList.remove(...ACCENT_CLASSES);
    if (accent !== DEFAULT_ACCENT) element.classList.add(accentClass(accent));
  }
  var COPY_FEEDBACK_MS = 1200;

  // src/welcome/keyboard.js
  var KEYS = {
    Alt: { symbol: "⌥", name: "Alt", modifier: "altKey" },
    Option: { symbol: "⌥", name: "Option", modifier: "altKey" },
    "⌥": { symbol: "⌥", name: "Option", modifier: "altKey" },
    Shift: { symbol: "⇧", name: "Shift", modifier: "shiftKey" },
    "⇧": { symbol: "⇧", name: "Shift", modifier: "shiftKey" },
    Ctrl: { symbol: "⌃", name: "Ctrl", modifier: "ctrlKey" },
    MacCtrl: { symbol: "⌃", name: "Control", modifier: "ctrlKey" },
    "⌃": { symbol: "⌃", name: "Control", modifier: "ctrlKey" },
    Command: { symbol: "⌘", name: "Command", modifier: "metaKey" },
    "⌘": { symbol: "⌘", name: "Command", modifier: "metaKey" }
  };
  function shortcutKeys(shortcut) {
    const value = String(shortcut ?? "").trim();
    if (!value) return [];
    if (value.includes("+")) return value.split("+").map((key) => key.trim()).filter(Boolean);
    return [...value];
  }
  function keyInfo(key) {
    return KEYS[key] ?? { symbol: key.toUpperCase(), name: "" };
  }
  function smallKeycaps(document2, keys) {
    return keys.map((key) => createElement(document2, "kbd", { className: "kbd", text: keyInfo(key).symbol }));
  }
  function renderKeycaps(document2, container, keys) {
    const caps = keys.map((key) => {
      const info = keyInfo(key);
      const cap = createElement(document2, "span", { className: "keycap" }, [
        createElement(document2, "span", { className: "keycap__symbol", text: info.symbol }),
        ...info.name ? [createElement(document2, "span", { className: "keycap__name", text: info.name })] : []
      ]);
      return { cap, info, key };
    });
    container.replaceChildren(...caps.map(({ cap }) => cap));
    const update = (event) => {
      for (const { cap, info, key } of caps) {
        const held = info.modifier ? event[info.modifier] : event.type === "keydown" && event.key.toLowerCase() === key.toLowerCase();
        cap.classList.toggle("is-pressed", Boolean(held));
      }
    };
    const release = () => caps.forEach(({ cap }) => cap.classList.remove("is-pressed"));
    const window2 = document2.defaultView;
    window2.addEventListener("keydown", update);
    window2.addEventListener("keyup", update);
    window2.addEventListener("blur", release);
    return caps.map(({ cap }) => cap);
  }

  // src/shared/price-parser.js
  var CURRENCY_TOKEN = new RegExp("₺|(?<!\\p{L})(?:[Tt][Ll]|TRY)(?!\\p{L})", "u");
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
  function hasForeignCurrency(text) {
    return new RegExp("(?!₺)\\p{Sc}", "u").test(text) || (text.toUpperCase().match(new RegExp("(?<!\\p{L})[A-Z]{3}(?!\\p{L})", "gu")) ?? []).some(isCurrencyCode);
  }
  function parseAmountInput(text) {
    const normalized = normalizePriceText(text);
    if (!normalized) return null;
    if (!hasCurrencyToken(normalized) && hasForeignCurrency(normalized)) return null;
    const tokens = amountTokens(normalized);
    if (tokens.length !== 1) return null;
    const parsed = parseAmountToken(tokens[0]);
    return parsed !== null && parsed > 0 ? parsed : null;
  }

  // src/welcome/launcher.js
  var NUMBER = /\d[\d.,\s]*/;
  function parseLauncherQuery(value) {
    const text = String(value ?? "");
    const numeric = NUMBER.exec(text)?.[0].trim() ?? "";
    const filter = text.replace(new RegExp(NUMBER.source, "g"), " ").replace(new RegExp("₺|(?<!\\p{L})(?:tl|try)(?!\\p{L})", "giu"), " ").trim().toLowerCase();
    return { amount: numeric ? parseAmountInput(numeric) : null, filter };
  }
  function createLauncher(options) {
    const { document: document2, input, tabs, list, note, status, actionHint, t: t2, locale: locale2, getRates, shops: shops2, copyText: copyText2, openUrl } = options;
    const el2 = (tag, opts, children) => createElement(document2, tag, opts, children);
    let tab = "convert";
    let active = 0;
    let rows = [];
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "true");
    list.setAttribute("role", "listbox");
    function convertRows(amount) {
      const { rates } = getRates();
      if (amount === null) return [];
      return buildConversions(amount, rates, REFERENCE_CURRENCIES, locale2).map(({ code, formatted }) => ({
        key: code,
        icon: currencySymbol(code, locale2) || code.slice(0, 1),
        label: currencyName(code, locale2),
        sub: code,
        value: `${formatted} ${code}`,
        action: { kind: "copy", text: `${formatted} ${code}` },
        search: `${code} ${currencyName(code, locale2)}`.toLowerCase()
      }));
    }
    function rateRows() {
      const { rates } = getRates();
      const perTry = REFERENCE_CURRENCIES.map((code) => ({ from: code, to: "TRY", rate: tryPerUnit(rates, code) })).filter(({ rate }) => rate !== null);
      const cross = CROSS_RATES.map(([from, to]) => ({ from, to, rate: crossRate(rates, from, to) })).filter(({ rate }) => rate !== null);
      return [...perTry, ...cross].map(({ from, to, rate }) => {
        const value = `${formatMoney(rate, locale2)} ${to}`;
        return {
          key: `${from}-${to}`,
          icon: currencySymbol(from, locale2) || from.slice(0, 1),
          label: `1 ${from}`,
          sub: currencyName(from, locale2),
          value: `= ${value}`,
          action: { kind: "copy", text: `1 ${from} = ${value}` },
          search: `${from} ${to} ${currencyName(from, locale2)}`.toLowerCase()
        };
      });
    }
    function shopRows() {
      return shops2.map((shop) => ({
        key: shop.id,
        icon: shop.name.slice(0, 1),
        label: shop.name,
        sub: shop.detail,
        value: shop.badge,
        action: shop.url ? { kind: "open", url: shop.url } : null,
        search: `${shop.name} ${shop.detail}`.toLowerCase()
      }));
    }
    function render() {
      const { amount, filter } = parseLauncherQuery(input.value);
      const all = tab === "convert" ? convertRows(amount) : tab === "rates" ? rateRows() : shopRows();
      rows = filter ? all.filter((row) => row.search.includes(filter)) : all;
      active = Math.min(active, Math.max(rows.length - 1, 0));
      for (const button of tabs) {
        const selected = button.dataset.tab === tab;
        button.setAttribute("aria-selected", String(selected));
        button.tabIndex = selected ? 0 : -1;
        if (selected) list.setAttribute("aria-label", button.textContent.trim());
      }
      actionHint.textContent = t2(tab === "shops" ? "welcome.launcher.open" : "welcome.launcher.copy");
      note.textContent = getRates().example && tab !== "shops" ? t2("welcome.launcher.example") : "";
      if (rows.length === 0) {
        const message = filter && (amount !== null || tab !== "convert") ? t2("welcome.launcher.noMatch", { query: filter }) : t2("welcome.launcher.empty");
        list.replaceChildren(el2("li", { className: "launcher__empty", text: message, attrs: { role: "presentation" } }));
        input.removeAttribute("aria-activedescendant");
        return;
      }
      list.replaceChildren(...rows.map((row, index) => {
        const item = el2("li", {
          className: `launcher__row${index === active ? " is-active" : ""}`,
          attrs: { id: `launcher-option-${index}`, role: "option", "aria-selected": String(index === active) }
        }, [
          el2("span", { className: "launcher__icon medallion", text: row.icon, attrs: { "aria-hidden": "true" } }),
          el2("span", { className: "launcher__label" }, [
            el2("span", { text: row.label }),
            ...row.sub ? [el2("span", { className: "launcher__sub", text: row.sub })] : []
          ]),
          ...row.value ? [el2("span", { className: "launcher__value", text: row.value })] : [],
          el2("kbd", { className: "kbd", text: "↵", attrs: { "aria-hidden": "true" } })
        ]);
        item.addEventListener("mousemove", () => setActive(index));
        item.addEventListener("click", () => void activate(index));
        return item;
      }));
      input.setAttribute("aria-activedescendant", `launcher-option-${active}`);
    }
    function setActive(index) {
      if (index === active || rows.length === 0) return;
      active = (index + rows.length) % rows.length;
      for (const [i, item] of [...list.children].entries()) {
        item.classList.toggle("is-active", i === active);
        item.setAttribute("aria-selected", String(i === active));
      }
      input.setAttribute("aria-activedescendant", `launcher-option-${active}`);
      list.children[active]?.scrollIntoView?.({ block: "nearest" });
    }
    async function activate(index) {
      const action = rows[index]?.action;
      if (!action) return;
      if (action.kind === "open") {
        openUrl(action.url);
        return;
      }
      if (await copyText2(action.text)) {
        status.textContent = t2("welcome.launcher.copied", { value: action.text });
        note.textContent = status.textContent;
      }
    }
    function setTab(next) {
      tab = next;
      active = 0;
      render();
    }
    input.addEventListener("input", () => {
      active = 0;
      render();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActive(active + (event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        void activate(active);
      }
    });
    for (const [index, button] of tabs.entries()) {
      button.addEventListener("click", () => setTab(button.dataset.tab));
      button.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const step = event.key === "ArrowRight" !== (document2.dir === "rtl") ? 1 : -1;
        const next = tabs[(index + step + tabs.length) % tabs.length];
        next.focus();
        setTab(next.dataset.tab);
      });
    }
    render();
    return { render, setTab };
  }

  // src/welcome/nav-tone.js
  function observeNavTone(document2, nav) {
    const window2 = document2.defaultView;
    const darkSurfaces = [...document2.querySelectorAll(".band, .bento__card--privacy")];
    let queued = false;
    const update = () => {
      queued = false;
      const bar = nav.getBoundingClientRect();
      const middle = bar.top + bar.height / 2;
      nav.classList.toggle(UI_DARK_CLASS, darkSurfaces.some((surface) => {
        const { top, bottom } = surface.getBoundingClientRect();
        return bottom > top && top <= middle && bottom >= middle;
      }));
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      window2.requestAnimationFrame(update);
    };
    update();
    window2.addEventListener("scroll", queue, { passive: true });
    window2.addEventListener("resize", queue, { passive: true });
  }

  // src/welcome/icons.js
  var SVG2 = "http://www.w3.org/2000/svg";
  var ICONS = {
    bag: {
      paths: ["M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z", "M3 6h18", "M16 10a4 4 0 0 1-8 0"]
    },
    scale: {
      paths: [
        "m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",
        "m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",
        "M7 21h10",
        "M12 3v18",
        "M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"
      ]
    },
    tag: {
      paths: ["M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"],
      circles: [[7.5, 7.5, 0.5]]
    },
    globe: {
      paths: ["M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20", "M2 12h20"],
      circles: [[12, 12, 10]]
    }
  };
  function createIcon(document2, name, className = "") {
    const icon = ICONS[name] ?? ICONS.globe;
    const svg = document2.createElementNS(SVG2, "svg");
    for (const [key, value] of Object.entries({
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.75",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true"
    })) svg.setAttribute(key, value);
    if (className) svg.setAttribute("class", className);
    for (const d of icon.paths ?? []) {
      const path = document2.createElementNS(SVG2, "path");
      path.setAttribute("d", d);
      svg.append(path);
    }
    for (const [cx, cy, r] of icon.circles ?? []) {
      const circle = document2.createElementNS(SVG2, "circle");
      circle.setAttribute("cx", String(cx));
      circle.setAttribute("cy", String(cy));
      circle.setAttribute("r", String(r));
      svg.append(circle);
    }
    return svg;
  }

  // src/welcome/shops.js
  var SHOP_CATEGORIES = Object.freeze(["all", "marketplace", "comparison", "classifieds", "anyShop"]);
  var SITE_STYLE = Object.freeze({
    trendyol: { category: "marketplace", icon: "bag" },
    hepsiburada: { category: "marketplace", icon: "bag" },
    n11: { category: "marketplace", icon: "bag" },
    akakce: { category: "comparison", icon: "scale" },
    sahibinden: { category: "classifieds", icon: "tag" }
  });
  function shopEntries(sites, t2) {
    return [
      ...sites.map((site) => ({
        id: site.id,
        name: site.name,
        detail: t2(`welcome.shop.${site.id}`),
        ...SITE_STYLE[site.id] ?? { category: "marketplace", icon: "bag" },
        badge: t2("welcome.launcher.auto"),
        url: `https://www.${site.hostname}/`
      })),
      {
        id: "any",
        name: t2("welcome.shop.any.title"),
        detail: t2("welcome.shop.any"),
        category: "anyShop",
        icon: "globe",
        badge: t2("welcome.launcher.onDemand")
      }
    ];
  }
  function renderShops({ document: document2, filters, grid, entries, t: t2 }) {
    const el2 = (tag, options, children) => createElement(document2, tag, options, children);
    let active = "all";
    const buttons = SHOP_CATEGORIES.filter((category) => category === "all" || entries.some((entry) => entry.category === category)).map((category) => {
      const button = el2("button", {
        className: "filter",
        text: t2(`welcome.shops.${category}`),
        attrs: { type: "button", "aria-pressed": String(category === active), "data-category": category }
      });
      button.addEventListener("click", () => {
        active = category;
        render();
      });
      return button;
    });
    filters.replaceChildren(...buttons);
    function render() {
      for (const button of buttons) {
        button.setAttribute("aria-pressed", String(button.dataset.category === active));
      }
      const visible = entries.filter((entry) => active === "all" || entry.category === active);
      grid.replaceChildren(...visible.map((entry) => el2("li", { className: "shop-card cloud-card tilt", attrs: { "data-shop": entry.id } }, [
        el2("span", { className: "medallion tilt__front" }, [createIcon(document2, entry.icon, "shop-card__icon")]),
        el2("div", { className: "shop-card__body" }, [
          el2("span", { className: "shop-card__name", text: entry.name }),
          el2("span", { className: "shop-card__text", text: entry.detail }),
          el2("span", { className: "badge", text: entry.badge })
        ])
      ])));
    }
    render();
    return { render };
  }

  // src/welcome/tilt.js
  var SELECTOR = ".tilt";
  var MAX_DEGREES = 3.5;
  var ALLOWED = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
  function tiltCards(document2) {
    const allowed = document2.defaultView.matchMedia?.(ALLOWED);
    if (!allowed) return;
    let current = null;
    const release = () => {
      current?.classList.remove("is-tilted");
      current = null;
    };
    document2.addEventListener("pointermove", (event) => {
      const target = (
        /** @type {Element} */
        event.target
      );
      const card = allowed.matches ? (
        /** @type {HTMLElement|null} */
        target.closest?.(SELECTOR) ?? null
      ) : null;
      if (card !== current) release();
      if (!card) return;
      current = card;
      const { left, top, width, height } = card.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
      const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
      const set = (name, value) => card.style.setProperty(name, value);
      set("--_tilt-x", `${((0.5 - y) * 2 * MAX_DEGREES).toFixed(2)}deg`);
      set("--_tilt-y", `${((x - 0.5) * 2 * MAX_DEGREES).toFixed(2)}deg`);
      set("--_light-x", `${(x * 100).toFixed(1)}%`);
      set("--_light-y", `${(y * 100).toFixed(1)}%`);
      card.classList.add("is-tilted");
    }, { passive: true });
    document2.documentElement.addEventListener("pointerleave", release);
    document2.addEventListener("scroll", release, { passive: true });
  }

  // src/welcome/welcome.js
  var EXAMPLE_RATES = Object.freeze({ EUR: 50, USD: 43, TND: 14.6 });
  var EXAMPLE_PRICE = 3499;
  var DEFAULT_SHORTCUT = "Alt+Shift+C";
  var { t, locale, rtl } = createTranslator(detectLocale());
  var byId = (id) => (
    /** @type {HTMLElement} */
    document.getElementById(id)
  );
  var el = (tag, options, children) => createElement(document, tag, options, children);
  var settings = settingsFromStorage({});
  var snapshot = ratesFromStorage({});
  var currentRates = () => hasRates(snapshot) ? { rates: snapshot.rates, example: false } : { rates: EXAMPLE_RATES, example: true };
  document.documentElement.lang = locale;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.title = t("welcome.title");
  localizeDocument(document, t);
  setLinks();
  var shops = shopEntries(SITES, t);
  var launcher = createLauncher({
    document,
    input: (
      /** @type {HTMLInputElement} */
      byId("launcherInput")
    ),
    tabs: (
      /** @type {HTMLButtonElement[]} */
      [...document.querySelectorAll(".launcher__tab")]
    ),
    list: byId("launcherList"),
    note: byId("launcherNote"),
    status: byId("launcherStatus"),
    actionHint: byId("launcherAction"),
    t,
    locale,
    getRates: currentRates,
    shops,
    copyText,
    openUrl: (url) => window.open(url, "_blank", "noopener")
  });
  renderShops({ document, filters: byId("shopFilters"), grid: byId("shopGrid"), entries: shops, t });
  renderDemos();
  var freshnessRing = createGlassRing(document, { size: 112, stroke: 13 });
  byId("freshnessRing").replaceWith(freshnessRing.element);
  observeNavTone(document, byId("nav"));
  tiltCards(document);
  byId("tryLauncher").addEventListener("click", () => byId("launcherInput").focus({ preventScroll: true }));
  void init();
  async function init() {
    const keys = shortcutKeys(await readShortcut() || DEFAULT_SHORTCUT);
    byId("heroKeys").replaceChildren(...smallKeycaps(document, keys));
    renderKeycaps(document, byId("keycaps"), keys);
    try {
      const [local, sync] = await Promise.all([
        chrome.storage.local.get([...RATE_STORAGE_KEYS]),
        chrome.storage.sync.get(Object.values(STORAGE_KEYS))
      ]);
      snapshot = ratesFromStorage(local);
      settings = settingsFromStorage(sync);
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "sync") {
          settings = applySettingsChanges(settings, changes) ?? settings;
          renderAccent();
          return;
        }
        const next = area === "local" ? applyRateChanges(snapshot, changes) : null;
        if (!next) return;
        snapshot = next;
        launcher.render();
        renderFreshness();
      });
    } catch {
    }
    launcher.render();
    renderFreshness();
    renderAccent();
  }
  function renderAccent() {
    for (const root of document.querySelectorAll(UI_SELECTOR)) applyAccent(root, settings.accent);
  }
  function setLinks() {
    byId("reportLink").setAttribute("href", REPORT_ISSUE_URL);
    byId("sourceLink").setAttribute("href", PROJECT_URL);
    byId("privacyLink").setAttribute("href", PRIVACY_URL);
    try {
      byId("version").textContent = `v${chrome.runtime.getManifest().version}`;
    } catch {
      byId("version").textContent = "";
    }
  }
  async function readShortcut() {
    try {
      const commands = await chrome.commands.getAll();
      return commands.find((command) => command.name === COMMAND_TOGGLE)?.shortcut ?? "";
    } catch {
      return "";
    }
  }
  function renderDemos() {
    const conversions = buildConversions(EXAMPLE_PRICE, EXAMPLE_RATES, Object.keys(EXAMPLE_RATES), locale);
    const label = `(≈ ${joinConversions(conversions, " · ")})`;
    const compact = `(≈ ${conversions[0].formatted} ${conversions[0].code} +${conversions.length - 1})`;
    const chip = (text, ...classes) => el("span", { className: [UI_CLASS, "convertili-conversion", ...classes].join(" "), text });
    byId("examplePrice").textContent = `${formatMoney(EXAMPLE_PRICE, locale)} TL`;
    byId("exampleChip").replaceChildren(chip(label, UI_AUTO_CLASS));
    byId("lightChip").replaceChildren(chip(compact, "convertili-conversion--compact"));
    byId("darkChip").replaceChildren(chip(compact, "convertili-conversion--compact", UI_DARK_CLASS));
    byId("alwaysDemo").textContent = t("sites.always", { site: "example.com" });
    const copyButton = el("button", {
      className: `${UI_CLASS} ${UI_AUTO_CLASS} convertili-conversion`,
      text: label,
      attrs: { type: "button" }
    });
    let timer;
    copyButton.addEventListener("click", async () => {
      if (!await copyText(joinConversions(conversions, " | "))) return;
      clearTimeout(timer);
      copyButton.classList.add("convertili-conversion--copied");
      copyButton.textContent = t("conversion.copied");
      timer = setTimeout(() => {
        copyButton.classList.remove("convertili-conversion--copied");
        copyButton.textContent = label;
      }, COPY_FEEDBACK_MS);
    });
    byId("copyDemo").replaceChildren(copyButton);
  }
  function renderFreshness() {
    const credit = rateCredit(snapshot);
    byId("rateCredit").textContent = t("rates.credit", { provider: credit.name });
    byId("rateCredit").setAttribute("href", credit.url);
    const badge = byId("freshness");
    const publishedAt = ratesPublishedAt(snapshot);
    if (!hasRates(snapshot) || !Number.isFinite(publishedAt)) {
      badge.textContent = t("welcome.launcher.example");
      badge.dataset.tone = "warning";
      freshnessRing.set(0);
      freshnessRing.hub.textContent = "";
      return;
    }
    const age = formatAge(publishedAt, Date.now(), locale, "short");
    badge.textContent = [t("rates.updated", { age }), snapshot.source].filter(Boolean).join(" · ");
    badge.dataset.tone = "success";
    const left = freshnessLeft(snapshot);
    freshnessRing.set(left, left < RATE_FRESHNESS_LOW ? "warning" : "success");
    freshnessRing.hub.textContent = formatShortAge(publishedAt, Date.now(), locale);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
})();
