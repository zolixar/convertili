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

  // src/content/ui.js
  var UI_CLASS = "convertili-ui";
  var UI_SELECTOR = `.${UI_CLASS}`;
  var ACCENT_CLASSES = ACCENTS.filter((name) => name !== DEFAULT_ACCENT).map(accentClass);
  function accentClass(accent) {
    return `convertili-ui--accent-${accent}`;
  }
  function applyAccent(element, accent = DEFAULT_ACCENT) {
    element.classList.remove(...ACCENT_CLASSES);
    if (accent !== DEFAULT_ACCENT) element.classList.add(accentClass(accent));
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
  function rateCredit(snapshot) {
    return RATE_CREDITS[snapshot.source] ?? RATE_CREDITS[RATE_SOURCE];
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
  function crossRate(rates, from, to) {
    const fromRate = tryPerUnit(rates, from);
    const toRate = tryPerUnit(rates, to);
    if (fromRate === null || toRate === null) return null;
    return fromRate / toRate;
  }
  function isStale(timestamp, now = Date.now(), maxAge = RATE_STALE_MS) {
    return !Number.isFinite(timestamp) || now - Number(timestamp) > maxAge;
  }
  function freshnessLeft(snapshot, now = Date.now()) {
    const left = (timestamp, maxAge) => Number.isFinite(timestamp) ? 1 - (now - Number(timestamp)) / maxAge : 0;
    return Math.min(1, Math.max(0, Math.min(
      left(snapshot.updatedAt, RATE_STALE_MS),
      left(ratesPublishedAt(snapshot), RATE_PROVIDER_STALE_MS)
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
  function formatFee(feePercent, locale2 = "en-US") {
    return new Intl.NumberFormat(locale2, { maximumFractionDigits: 1 }).format(feePercent);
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
  function originPattern(url) {
    try {
      const { protocol, hostname } = new URL(url ?? "");
      return /^https?:$/.test(protocol) && hostname ? `${protocol}//${hostname}/*` : null;
    } catch {
      return null;
    }
  }
  function rememberedOrigins(granted, manifest) {
    const required = /* @__PURE__ */ new Set([
      ...manifest.host_permissions ?? [],
      ...(manifest.content_scripts ?? []).flatMap((script) => script.matches ?? [])
    ]);
    return granted.filter((origin) => !required.has(origin));
  }
  function patternLabel(pattern) {
    const match = /^https?:\/\/([^/*]+)\/\*$/.exec(pattern);
    return match ? match[1] : pattern;
  }

  // src/popup/currency-picker.js
  function createCurrencyPicker({
    document: document2,
    chips,
    toggle,
    picker,
    search,
    options,
    noMatch,
    count: count2,
    t: t2,
    locale: locale2,
    onChange,
    notify
  }) {
    const el2 = (tag, opts, children) => createElement(document2, tag, opts, children);
    let selected = [];
    let available = [];
    toggle.addEventListener("click", () => {
      const open = picker.hidden;
      picker.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) search.focus();
    });
    search.addEventListener("input", filter);
    search.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      picker.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    });
    function change(code, add) {
      if (add && !selected.includes(code)) {
        if (selected.length >= MAX_CURRENCIES) {
          notify(t2("status.maxCurrencies", { max: MAX_CURRENCIES }), "warning");
          return false;
        }
        selected = [...selected, code];
      } else if (!add && selected.includes(code)) {
        if (selected.length === 1) {
          notify(t2("status.keepOne"), "warning");
          return false;
        }
        selected = selected.filter((item) => item !== code);
      } else {
        return false;
      }
      renderChips();
      onChange([...selected]);
      return true;
    }
    function renderChips() {
      count2.textContent = t2("currencies.count", { count: selected.length });
      chips.replaceChildren(...selected.map((code) => {
        const name = currencyName(code, locale2);
        const remove = el2("button", {
          className: "chip__remove",
          text: "×",
          attrs: { type: "button", "aria-label": t2("currencies.remove", { currency: name }), title: name }
        });
        remove.addEventListener("click", () => {
          const index = selected.indexOf(code);
          if (!change(code, false)) return;
          syncChecks();
          const rest = (
            /** @type {NodeListOf<HTMLElement>} */
            chips.querySelectorAll(".chip__remove")
          );
          rest[Math.min(index, rest.length - 1)]?.focus();
        });
        return el2("span", { className: "chip", attrs: { "data-code": code, title: name } }, [
          el2("span", { className: "chip__symbol", text: currencySymbol(code, locale2), attrs: { "aria-hidden": "true" } }),
          el2("span", { text: code }),
          remove
        ]);
      }));
    }
    function renderOptions() {
      const byName = (a, b) => currencyName(a, locale2).localeCompare(currencyName(b, locale2), locale2);
      const rest = available.filter((code) => !selected.includes(code)).sort(byName);
      options.replaceChildren(...[...selected, ...rest].map((code) => {
        const name = currencyName(code, locale2);
        const input = el2("input", {
          className: "visually-hidden",
          attrs: { type: "checkbox", name: "convertili-currency", value: code }
        });
        input.checked = selected.includes(code);
        input.addEventListener("change", () => {
          if (!change(code, input.checked)) input.checked = !input.checked;
        });
        return el2("label", {
          className: "picker__option",
          attrs: { "data-search": `${code} ${name}`.toLowerCase() }
        }, [
          input,
          el2("span", { className: "picker__symbol", text: currencySymbol(code, locale2), attrs: { "aria-hidden": "true" } }),
          el2("span", { className: "picker__name truncate", text: name }),
          el2("span", { className: "picker__code", text: code })
        ]);
      }));
      filter();
    }
    function syncChecks() {
      for (const input of options.querySelectorAll("input")) {
        input.checked = selected.includes(
          /** @type {HTMLInputElement} */
          input.value
        );
      }
    }
    function filter() {
      const query = search.value.trim().toLowerCase();
      let shown = 0;
      for (
        const option of
        /** @type {NodeListOf<HTMLElement>} */
        options.querySelectorAll(".picker__option")
      ) {
        const match = !query || option.dataset.search.includes(query);
        option.hidden = !match;
        if (match) shown += 1;
      }
      noMatch.hidden = shown > 0;
    }
    return {
      /** @param {string[]} codes */
      setSelected(codes) {
        if (codes.length === selected.length && codes.every((code, i) => code === selected[i])) return;
        selected = [...codes];
        renderChips();
        renderOptions();
      },
      /** @param {string[]} codes currencies with a usable rate */
      setAvailable(codes) {
        const next = [...new Set(codes)].filter(isCurrencyCode);
        if (next.length === available.length && next.every((code, i) => code === available[i])) return;
        available = next;
        renderOptions();
      }
    };
  }

  // src/popup/report.js
  function pageForReport(url) {
    try {
      const { protocol, origin, pathname } = new URL(url ?? "");
      return /^https?:$/.test(protocol) ? `${origin}${pathname}` : `${protocol} page`;
    } catch {
      return "unknown";
    }
  }
  function isoOrUnknown(timestamp) {
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString().replace(/\.\d+Z$/, "Z") : "unknown";
  }
  function buildReport({ version, url, status, settings, rates, browser, locale: locale2 }) {
    const count2 = (value) => Number.isFinite(value) ? String(value) : "n/a";
    return [
      `Convertili ${version} page report`,
      `Page: ${pageForReport(url)}`,
      `Site: ${status?.site ?? "not running"}`,
      `Conversion: ${settings.enabled ? "on" : "off"} · ${settings.currencies.join(", ")} · ${settings.displayMode} cards`,
      `Price elements matched: ${count2(status?.candidates)}`,
      `Conversions shown: ${count2(status?.conversions)}`,
      `Product panel: ${status ? status.fallbackPanel ? "shown" : "not shown" : "n/a"}`,
      `Rates: published ${isoOrUnknown(rates.providerUpdatedAt)}, checked ${isoOrUnknown(rates.updatedAt)}, ${rates.source || "no source"}`,
      `Browser: ${browser} · UI language: ${locale2}`,
      "",
      "What looks wrong? (a price without a conversion, a wrong amount, a misplaced or overlapping chip…)",
      ""
    ].join("\n");
  }
  function browserName(userAgent) {
    const edge = /Edg\/(\d+)/.exec(userAgent ?? "");
    if (edge) return `Edge ${edge[1]}`;
    const chrome2 = /Chrome\/(\d+)/.exec(userAgent ?? "");
    return chrome2 ? `Chrome ${chrome2[1]}` : "unknown";
  }

  // src/popup/popup.js
  var TOAST_MS = 2600;
  var CONVERT_CHECK_DELAYS_MS = [300, 500];
  var REPORT_OPEN_DELAY_MS = 1200;
  var { t, locale, rtl } = createTranslator(detectLocale());
  var byId = (id) => (
    /** @type {HTMLElement} */
    document.getElementById(id)
  );
  var el = (tag, options, children) => createElement(document, tag, options, children);
  var elements = {
    toggle: (
      /** @type {HTMLInputElement} */
      byId("enableToggle")
    ),
    pageActions: byId("pageActions"),
    convertPage: (
      /** @type {HTMLButtonElement} */
      byId("convertPage")
    ),
    alwaysRow: byId("alwaysRow"),
    alwaysToggle: (
      /** @type {HTMLInputElement} */
      byId("alwaysToggle")
    ),
    alwaysLabel: byId("alwaysLabel"),
    sitesSection: byId("sitesSection"),
    sitesCount: byId("sitesCount"),
    sitesList: byId("sitesList"),
    amount: (
      /** @type {HTMLInputElement} */
      byId("amountInput")
    ),
    quickResults: byId("quickResults"),
    lastUpdated: byId("lastUpdated"),
    refresh: (
      /** @type {HTMLButtonElement} */
      byId("refreshRates")
    ),
    exchanges: byId("exchangeRates"),
    rateCredit: (
      /** @type {HTMLAnchorElement} */
      byId("rateCredit")
    ),
    currencyCount: byId("currencyCount"),
    fee: (
      /** @type {HTMLInputElement} */
      byId("feeInput")
    ),
    /** @type {NodeListOf<HTMLInputElement>} */
    displayInputs: document.querySelectorAll('input[name="displayMode"]'),
    /** @type {NodeListOf<HTMLInputElement>} */
    accentInputs: document.querySelectorAll('input[name="accent"]'),
    accentName: byId("accentName"),
    siteStatus: byId("siteStatus"),
    shortcut: byId("shortcutHint"),
    report: byId("reportProblem"),
    version: byId("version"),
    toast: byId("statusNotification")
  };
  var state = {
    settings: settingsFromStorage({}),
    rates: ratesFromStorage({}),
    /** @type {chrome.tabs.Tab|null} */
    activeTab: null,
    /** @type {SiteStatus|null} */
    siteStatus: null,
    /** @type {string|null} match pattern offered by "Always convert on …" */
    alwaysPattern: null,
    converting: false,
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    toastTimer: void 0
  };
  var freshnessRing = createGlassRing(document, { size: 36, stroke: 4, small: true });
  elements.refresh.prepend(freshnessRing.element);
  void init();
  async function init() {
    try {
      localizeStatic();
      bindEvents();
      await loadState();
      render();
      renderVersion();
      void renderShortcut();
      installStorageListener();
      installPermissionListener();
      await Promise.all([updateSiteStatus(), renderRememberedSites()]);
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
    localizeDocument(document, t);
  }
  var currencyPicker = createCurrencyPicker({
    document,
    chips: byId("currencyChips"),
    toggle: (
      /** @type {HTMLButtonElement} */
      byId("addCurrency")
    ),
    picker: byId("currencyPicker"),
    search: (
      /** @type {HTMLInputElement} */
      byId("currencySearch")
    ),
    options: byId("currencyOptions"),
    noMatch: byId("currencyNoMatch"),
    count: elements.currencyCount,
    t,
    locale,
    onChange: (currencies) => {
      state.settings = { ...state.settings, currencies };
      renderQuickConvert();
      void persistSettings();
    },
    notify: showToast
  });
  function bindEvents() {
    elements.toggle.addEventListener("change", onToggleChange);
    elements.refresh.addEventListener("click", () => void refreshRates({ force: true }));
    elements.amount.addEventListener("input", renderQuickConvert);
    elements.convertPage.addEventListener("click", () => void convertCurrentPage());
    elements.alwaysToggle.addEventListener("change", onAlwaysChange);
    elements.report.addEventListener("click", () => void reportProblem());
    elements.fee.addEventListener("input", onFeeInput);
    elements.fee.addEventListener("change", onFeeChange);
    for (const input of elements.displayInputs) {
      input.addEventListener("change", onDisplayModeChange);
    }
    for (const input of elements.accentInputs) {
      input.addEventListener("change", onAccentChange);
    }
  }
  async function loadState() {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get(Object.values(STORAGE_KEYS)),
      chrome.storage.local.get([...RATE_STORAGE_KEYS])
    ]);
    state.settings = settingsFromStorage(sync);
    state.rates = ratesFromStorage(local);
  }
  function installPermissionListener() {
    const refresh = () => void Promise.all([renderRememberedSites(), updateSiteStatus()]);
    chrome.permissions.onAdded.addListener(refresh);
    chrome.permissions.onRemoved.addListener(refresh);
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
    const { enabled, currencies, displayMode, feePercent } = state.settings;
    elements.toggle.checked = enabled;
    currencyPicker.setSelected(currencies);
    for (const input of elements.displayInputs) input.checked = input.value === displayMode;
    renderAccent();
    if (document.activeElement !== elements.fee) elements.fee.value = feePercent > 0 ? String(feePercent) : "";
  }
  function renderAccent() {
    const { accent } = state.settings;
    for (const input of elements.accentInputs) input.checked = input.value === accent;
    elements.accentName.textContent = t(`accent.${accent}`);
    applyAccent(document.documentElement, accent);
  }
  function renderRates() {
    currencyPicker.setAvailable([
      ...DEFAULT_CURRENCIES,
      ...state.settings.currencies,
      ...Object.keys(state.rates.rates)
    ]);
    const tryRows = [];
    for (const code of REFERENCE_CURRENCIES) {
      const rate = tryPerUnit(state.rates.rates, code);
      if (rate !== null) tryRows.push([`1 ${code}`, `= ${formatMoney(rate, locale)} TRY`]);
    }
    const crossRows = [];
    for (const [from, to] of CROSS_RATES) {
      const rate = crossRate(state.rates.rates, from, to);
      if (rate !== null) crossRows.push([`1 ${from}`, `= ${formatMoney(rate, locale)} ${to}`]);
    }
    elements.exchanges.replaceChildren(
      ...tryRows.length === 0 ? [notice(t("rates.unavailable"))] : [tryRows, crossRows].filter((rows) => rows.length > 0).map(rateList)
    );
    const credit = rateCredit(state.rates);
    elements.rateCredit.textContent = t("rates.credit", { provider: credit.name });
    elements.rateCredit.href = credit.url;
    renderFreshness();
  }
  function renderFreshness() {
    const label = elements.lastUpdated;
    const { updatedAt, source } = state.rates;
    const publishedAt = ratesPublishedAt(state.rates);
    if (!Number.isFinite(publishedAt)) {
      freshnessRing.set(0);
      label.textContent = t("rates.notDownloaded");
      label.removeAttribute("title");
      setTone(label, null);
      return;
    }
    const now = Date.now();
    const left = freshnessLeft(state.rates, now);
    const stale = isStale(updatedAt, now) || isStale(publishedAt, now, RATE_PROVIDER_STALE_MS);
    const age = (timestamp) => formatAge(timestamp, now, locale, "short");
    label.textContent = t("rates.updated", { age: age(publishedAt) }) + (stale ? ` · ${t("rates.stale")}` : "");
    label.title = [
      Number.isFinite(updatedAt) ? t("rates.checked", { age: age(updatedAt) }) : "",
      source ? t("rates.source", { source }) : ""
    ].filter(Boolean).join(" · ");
    setTone(label, stale ? "warning" : null);
    freshnessRing.set(left, left < RATE_FRESHNESS_LOW ? "warning" : "success");
  }
  function renderQuickConvert() {
    const raw = elements.amount.value.trim();
    elements.quickResults.replaceChildren(...raw ? [quickResult(raw)] : []);
  }
  function quickResult(raw) {
    const amount = parseAmountInput(raw);
    if (amount === null) return notice(t("quick.invalid"));
    const { currencies, feePercent } = state.settings;
    const conversions = buildConversions(amount, state.rates.rates, currencies, locale, feePercent);
    if (conversions.length === 0) return notice(t("quick.unavailable"));
    const list = rateList(
      conversions.map(({ code, formatted }) => [currencyName(code, locale), `≈ ${formatted} ${code}`])
    );
    if (feePercent <= 0) return list;
    const fee = el("p", { className: "caption", text: t("fee.included", { fee: formatFee(feePercent, locale) }) });
    return el("div", {}, [list, fee]);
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
  function onFeeInput() {
    const feePercent = normalizeFeePercent(elements.fee.value);
    if (feePercent === state.settings.feePercent) return;
    state.settings = { ...state.settings, feePercent };
    renderQuickConvert();
    void persistSettings();
  }
  function onFeeChange() {
    onFeeInput();
    const { feePercent } = state.settings;
    elements.fee.value = feePercent > 0 ? String(feePercent) : "";
    showToast(t("status.feeSaved", { fee: formatFee(feePercent, locale) }), "success");
  }
  function onDisplayModeChange(event) {
    const { value } = (
      /** @type {HTMLInputElement} */
      event.target
    );
    state.settings = { ...state.settings, displayMode: value === "full" ? "full" : "compact" };
    void persistSettings();
  }
  function onAccentChange(event) {
    const { value } = (
      /** @type {HTMLInputElement} */
      event.target
    );
    state.settings = { ...state.settings, accent: value };
    renderAccent();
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
  function setRates(snapshot) {
    state.rates = snapshot;
    renderRates();
    renderQuickConvert();
  }
  function onRatesStored(changes) {
    const next = applyRateChanges(state.rates, changes);
    if (next) setRates(next);
  }
  async function ensureRates() {
    if (hasRates(state.rates) && !isStale(state.rates.updatedAt)) return;
    await refreshRates({ force: false, silent: true });
  }
  async function refreshRates({ force, silent = false }) {
    setRefreshing(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: force ? MESSAGES.refreshRates : MESSAGES.ensureRates
      });
      if (response?.ok) {
        const { rates, updatedAt, providerUpdatedAt, source } = state.rates;
        setRates(ratesFromStorage({
          [STORAGE_KEYS.rates]: response.rates ?? rates,
          [STORAGE_KEYS.ratesUpdatedAt]: response.updatedAt ?? updatedAt,
          [STORAGE_KEYS.ratesProviderUpdatedAt]: response.providerUpdatedAt ?? providerUpdatedAt,
          [STORAGE_KEYS.ratesSource]: response.source ?? source
        }));
        if (!silent) showToast(t("status.ratesUpdated"), "success");
      } else if (!silent) {
        showToast(t(response?.rates ? "rates.refreshFailed" : "rates.refreshError"), "danger");
      } else if (!hasRates(state.rates)) {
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
    const status = tab ? await querySite(tab.id) : null;
    state.activeTab = tab;
    state.siteStatus = status;
    const builtIn = siteFromUrl(tab?.url);
    const pattern = builtIn ? null : originPattern(tab?.url);
    const always = pattern ? await hasSiteAccess(pattern) : false;
    state.alwaysPattern = pattern;
    if (status) {
      const name = status.site === "generic" ? t("sites.generic") : siteName(status.site);
      const { enabled } = state.settings;
      if (enabled && foundNoPrices(status)) setSiteStatus(t("sites.noPrices"), "warning");
      else setSiteStatus(t(enabled ? "sites.active" : "sites.paused", { site: name }), enabled ? "success" : null);
    } else {
      setSiteStatus(t("sites.notActive"), null);
    }
    renderPageActions({
      canConvert: !status && state.settings.enabled && /^https?:/i.test(tab?.url ?? ""),
      host: pattern ? new URL(tab.url).hostname : null,
      always
    });
    return Boolean(status);
  }
  function foundNoPrices(status) {
    return status.active && status.conversions === 0 && !status.fallbackPanel && hasRates(state.rates);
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
      return response?.site ? response : null;
    } catch {
      return null;
    }
  }
  async function hasSiteAccess(pattern) {
    try {
      return await chrome.permissions.contains({ origins: [pattern] });
    } catch {
      return false;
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
      if (!converted) showToast(t("sites.convertError"), "danger");
      else if (foundNoPrices(state.siteStatus)) showToast(t("sites.noPrices"), "warning");
      else showToast(t("status.pageConverted"), "success");
    } catch (error) {
      console.error("Convertili: could not convert this page", error);
      showToast(t("sites.convertError"), "danger");
    } finally {
      state.converting = false;
      elements.convertPage.disabled = false;
      elements.convertPage.textContent = t("sites.convertPage");
    }
  }
  function onAlwaysChange() {
    const pattern = state.alwaysPattern;
    const input = elements.alwaysToggle;
    if (!pattern) return;
    const site = new URL(pattern.replace("/*", "/")).hostname;
    const enable = input.checked;
    const change = enable ? chrome.permissions.request({ origins: [pattern] }) : chrome.permissions.remove({ origins: [pattern] });
    void change.then(async (applied) => {
      if (!applied) {
        input.checked = !enable;
        if (enable) showToast(t("status.alwaysDenied"), "warning");
        return;
      }
      showToast(t(enable ? "status.alwaysOn" : "status.alwaysOff", { site }), "success");
      if (enable) await waitForConversion();
    }).catch((error) => {
      console.error("Convertili: could not change site access", error);
      input.checked = !enable;
      showToast(t("status.alwaysDenied"), "danger");
    });
  }
  async function renderRememberedSites() {
    let patterns = [];
    try {
      const { origins = [] } = await chrome.permissions.getAll();
      patterns = rememberedOrigins(origins, chrome.runtime.getManifest());
    } catch {
    }
    elements.sitesSection.hidden = patterns.length === 0;
    elements.sitesCount.textContent = patterns.length === 1 ? t("sites.countOne") : t("sites.count", { count: patterns.length });
    elements.sitesList.replaceChildren(...patterns.map(rememberedSiteItem));
  }
  function rememberedSiteItem(pattern) {
    const site = patternLabel(pattern);
    const label = t("sites.remove", { site });
    const remove = el("button", {
      className: "btn btn--icon btn--small",
      text: "×",
      attrs: { type: "button", "aria-label": label, title: label }
    });
    remove.addEventListener("click", () => void forgetSite(pattern, site));
    return el("li", { className: "site-list__item" }, [el("span", { className: "truncate", text: site }), remove]);
  }
  async function forgetSite(pattern, site) {
    const removed = await chrome.permissions.remove({ origins: [pattern] }).catch(() => false);
    if (removed) showToast(t("status.alwaysOff", { site }), "success");
    await Promise.all([renderRememberedSites(), updateSiteStatus()]);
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
  function renderPageActions({ canConvert, host, always }) {
    elements.convertPage.hidden = !canConvert;
    elements.alwaysRow.hidden = !host;
    if (host) {
      elements.alwaysLabel.textContent = t("sites.always", { site: host });
      elements.alwaysToggle.checked = always;
    }
    elements.pageActions.hidden = !canConvert && !host;
  }
  function setSiteStatus(text, tone) {
    elements.siteStatus.textContent = text;
    setTone(elements.siteStatus, tone);
  }
  async function reportProblem() {
    const report = buildReport({
      version: chrome.runtime.getManifest().version,
      url: state.activeTab?.url,
      status: state.siteStatus,
      settings: state.settings,
      rates: state.rates,
      browser: browserName(navigator.userAgent),
      locale
    });
    try {
      await navigator.clipboard.writeText(report);
    } catch (error) {
      console.error("Convertili: could not copy the report", error);
      showToast(t("report.failed"), "danger");
      return;
    }
    showToast(t("report.copied"), "success");
    setTimeout(() => void chrome.tabs.create({ url: REPORT_ISSUE_URL }), REPORT_OPEN_DELAY_MS);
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
