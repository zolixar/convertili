<p align="center"><img src="src/icons/logo.svg" width="96" height="96" alt="Convertili logo"></p>

# Convertili

**A Chrome extension that turns Turkish Lira prices into the currencies you actually think in.**

Convertili converts TL prices on Trendyol, Hepsiburada, N11, Akakce and Sahibinden automatically. On any other shop, convert a page with one click, or tell Convertili to always convert that site.

[![Version](https://img.shields.io/badge/version-2.3.0-blue.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-105%2B-4285F4.svg)](https://www.google.com/chrome/)

---

## Features

- **Automatic conversions** on Trendyol, Hepsiburada, N11, Akakce and Sahibinden, placed so they never clip a price or misalign a product grid (checked against the live sites).
- **Any other shop**: **Convert this page** once, or tick **Always convert on _site_**. That asks Chrome for access to that one site; the popup lists remembered sites so you can remove them.
- **Right-click to convert** any selected amount, such as "1.234,56 TL", on any page.
- **Any currency**: pick up to six of the 150+ currencies the rate provider publishes, with a searchable list. Names and symbols follow your language.
- **Card fee markup**: add your bank's foreign-exchange fee (0–10%) to every conversion. Conversions say when a fee is included.
- **Click to copy** converted prices. Conversions are native buttons, so they work with the keyboard.
- **Structured price fallback**: on generic pages, a product price published as JSON-LD, Open Graph tags or microdata appears in a small panel. As a last resort, Convertili scans the page text for TL amounts.
- **Honest freshness**: the popup shows when the provider published the rates, not only when Convertili fetched them, and flags stale rates.
- **Reliable rates**: the service worker owns the rate request, caches it for an hour, falls back to a second provider if the first fails, and never replaces a good cache with a failed fetch.
- **Live updates**: changing currencies, the fee, the display mode or the on/off switch updates open tabs immediately. The popup also says when a page has no lira prices.
- **Accent colour**: conversions, the switch and the main button are graphite, or blue, green, purple, pink or orange if you pick one in the popup.
- **Localized** in English, Turkish, French and Arabic (right-to-left), following Chrome's UI language, including the Chrome Web Store listing.
- **One consistent design**: white, mist and charcoal with sculpted glass controls, on one token-based design system. The popup and welcome page follow your light or dark system setting; conversions follow the shop page they sit on. See [DESIGN.md](DESIGN.md).
- **Accessible**: native controls, visible focus, screen-reader announcements, reduced-motion, reduced-transparency, high-contrast and forced-colours support. Text colours are tested against WCAG AA.
- **Report a problem** from the popup: it copies a short, content-free report for a GitHub issue.
- **Private**: no analytics, no tracking, and no page content leaves the browser. See [PRIVACY.md](PRIVACY.md).

> [Rates by Exchange Rate API](https://www.exchangerate-api.com) (the free `open.er-api.com` v6 endpoint), with the open-source [currency-api](https://github.com/fawazahmed0/exchange-api) on jsDelivr as a fallback. Providers publish daily reference rates, so this is an indicative converter, not a trading or checkout rate.

---

## Supported sites

| Site | Coverage |
|---|---|
| **Trendyol** | Search and category cards, product pages, TY Plus pricing, basket, favourites and orders |
| **Hepsiburada** | Search results, listings, sponsored cards and product pages |
| **N11** | Search results, deal cards and product pages |
| **Akakce** | Product and merchant price listings |
| **Sahibinden** | Listings, search results and favourites |
| **Any other shop** | **Convert this page** or **Always convert**: common price selectors, JSON-LD / Open Graph / microdata prices, then a text scan |

Built-in support depends on each site's HTML. If a site changes its markup, update [`src/content/selectors.js`](src/content/selectors.js), refresh the fixture in `test/fixtures/`, and check the live page for layout shifts (see [CONTRIBUTING.md](CONTRIBUTING.md)).

---

## Install from source

Requirements: Node.js 22.22.2+ (Node.js 24 recommended) and Chrome 105+.

```bash
git clone https://github.com/zolixar/convertili.git
cd convertili
npm ci
npm run build
```

Then:

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder. The welcome page opens.
4. Visit a supported shop, or any other shop.

`dist/` is committed, so you can also load it without building.

### Updating, and fixing errors after a branch switch

Chrome reads an unpacked extension straight from `dist/`, so pulling, rebuilding or **switching Git branches changes the installed extension**, including its icon. After any of these:

1. Open `chrome://extensions/` and click the **reload** arrow on the Convertili card.
2. If the card has an **Errors** button, open it and click **Clear all**; old entries stay listed after the cause is gone.
3. Reload shop tabs that were already open.

| What you see | Cause and fix |
|---|---|
| An old icon or an old popup | `dist/` holds an older build. Check `git branch --show-current`, switch to the branch you want, then reload the extension. |
| "Service worker registration failed. Status code: 15" or "Cannot read properties of undefined (reading 'onClicked')" | The background worker and the manifest come from different builds. Reload the extension. |
| "Localisation used, but default_locale wasn't specified in the manifest" | `dist/` mixes files from two builds. Run `npm run build`, then reload the extension. |

---

## Usage

1. Click the Convertili icon in the toolbar.
2. Choose currencies (**+ Add** opens the searchable list), an optional card fee, and the display mode.
3. Open a supported shop: conversions appear next to TL prices.
4. On any other shop, click **Convert this page**, or tick **Always convert on _site_** so it converts on every visit.
5. Select an amount anywhere, right-click, and choose **Convert “…” with Convertili**.
6. Click a conversion to copy it.
7. Toggle conversion with `Alt+Shift+C`, or change the shortcut at `chrome://extensions/shortcuts`.

Compact product cards show the first selected currency plus a count; hover or focus a conversion to see all of them, or set **Display** to **All**.

---

## Permissions

| Permission | Why it is needed |
|---|---|
| `storage` | Save preferences in `chrome.storage.sync` and cache rates in `chrome.storage.local` |
| `alarms` | Refresh rates periodically in the background |
| `activeTab` | Check the active tab, convert it after **Convert this page**, and show a right-click result |
| `scripting` | Inject the converter after **Convert this page**, register it for **Always convert** sites, and show right-click results |
| `contextMenus` | The **Convert “…” with Convertili** menu item for selected text |
| `https://open.er-api.com/*` | Fetch exchange rates from the service worker |
| Optional host access (`https://*/*`, `http://*/*`) | Requested for **one site at a time**, only when you tick **Always convert** on it. Nothing is granted at install. |
| Content-script matches for the five built-in shops | Convert prices automatically on those shops |

The fallback rate provider needs no permission (it allows cross-origin requests). There is no `tabs` permission, no broad host access granted at install, no page-content upload and no remote code.

---

## How it works

```text
src/
├── manifest.json              # MV3 manifest; name/description are __MSG__ keys
├── globals.d.ts               # ambient types for the type checker
├── shared/                    # no chrome.* dependencies; unit-tested in Node
│   ├── constants.js           # storage keys, messages, sites, currencies, limits, URLs
│   ├── currencies.js          # ISO code validation, Intl names and symbols
│   ├── dom.js                 # createElement and localizeDocument helpers
│   ├── i18n.js, locales/      # translator and en/tr/fr/ar dictionaries
│   ├── json-ld.js             # Product JSON-LD price
│   ├── meta-price.js          # Open Graph and microdata prices
│   ├── price-parser.js        # Turkish/international price parsing and filtering
│   ├── rates.js               # provider payloads, conversion with fees, snapshots, formatting
│   ├── selection.js           # right-click selection → conversions
│   ├── settings.js            # settings schema, defaults, normalization
│   └── sites.js               # site detection, remembered-site patterns
├── background/
│   ├── index.js               # install, alarms, commands, messages, permissions
│   ├── rate-service.js        # single-flight refresh, provider fallback, cache
│   ├── site-access.js         # "Always convert": registered content scripts
│   └── context-menu.js        # "Convert … with Convertili"
├── content/
│   ├── index.js, generic.js   # built-in and on-demand entries
│   ├── selection.js           # injected right-click result panel
│   ├── runtime.js             # lifecycle, observer, product-price fallback
│   ├── converter.js           # idempotent rendering, copy, fee notes
│   ├── linked-conversions.js  # slots + detached buttons for prices inside links
│   ├── selectors.js           # per-site selectors, chip anchors, price blocks
│   ├── text-prices.js         # generic-page text scan
│   ├── theme.js               # dark-page detection
│   ├── jsonld-panel.js        # floating product/selection panel
│   └── ui.js                  # injected-UI class names and timings
├── popup/                     # popup.html/css/js, currency-picker.js, report.js
├── welcome/                   # landing page opened on install
└── styles/
    ├── tokens.css             # design tokens and themes
    ├── components.css         # shared extension-page components
    ├── fonts.css              # bundled Inter
    └── content.css            # injected UI (system fonts, isolated from hosts)
```

Data flow:

1. The service worker fetches rates (primary, then fallback), normalizes them to "TRY per unit", and stores rates plus fetch and publish timestamps.
2. Content runtimes read settings and cached rates, render conversions, and listen for DOM, settings and rate changes.
3. The popup reads the same storage, writes settings, and asks the worker to refresh rates.
4. **Convert this page** injects `generic.js` with `activeTab`. **Always convert** grants host access to one site, and the worker registers `generic.js` for it.
5. The context-menu click grants `activeTab`; the worker computes the result and injects `selection.js` to show it.
6. Message types are defined once in `MESSAGES` (`constants.js`).

### Price handling

The parser accepts `1.234,50 TL`, `29.999 TL`, `₺1.234,50`, `TL 2.500`, `TRY 999,90`, `2.500TL`, `1.29 TL`, `49 999 TL`, and NBSP thousand separators. It reads past a discount badge (`%20 1.299 TL`), filters installments, unit prices and dates, and rejects text with more than one amount, or digits that do not form one number, rather than joining them: no conversion is better than a wrong one. Crossed-out original prices are never converted. Currencies without minor units, such as yen, are shown without decimals.

### Placement

- One conversion per innermost price element; it updates or disappears with the price. After an update, open **Always convert** tabs switch to the new version by themselves; other open tabs keep the old one until you reload them or click **Convert this page**.
- Prices inside links or buttons get an invisible slot in their price area, and the copy button sits in a separate fixed layer aligned with it. That keeps buttons out of links and grids intact, and only on-screen slots are measured.
- Where a shop's price box is fixed-height and clipped (Hepsiburada listings), the conversion goes just above it instead (`chipAnchor`).
- Conversions never stretch inside flex or grid containers.

---

## Development

```bash
npm ci                # install exact dependencies
npm test              # unit, jsdom, design-token and release-script tests
npm run test:e2e      # build, then Playwright tests in Chromium with dist/ loaded
npm run lint          # ESLint
npm run typecheck     # TypeScript over the JSDoc types (no emit)
npm run check         # lint + typecheck + unit tests
npm run build         # development build → dist/
npm run build:prod    # minified build → release/unpacked/
npm run package       # minified build + release/convertili-<version>.zip
npm run icons         # re-render icon PNGs from src/icons/logo*.svg
npm run store-images  # re-render store/*.png from the built extension (uses installed Chrome)
```

First-time end-to-end setup: `npx playwright install chromium`.

Tests live in `test/` (Node test runner with jsdom) and `e2e/` (Playwright). The end-to-end tests load the real extension and serve shop pages from fixtures with CSS that reproduces each shop's layout traps (fixed-height price boxes, stretching flex columns), so placement regressions fail in CI. They run offline: rate providers and shops are routed, and DNS is blocked.

CI (`.github/workflows/ci.yml`) runs lint, type check, unit tests, the build, a check that the committed `dist/` matches the source, packaging, and the end-to-end suite. Releases are automated; see [CONTRIBUTING.md](CONTRIBUTING.md#releasing).

---

## Known limitations

- **Amazon.com.tr** is not supported yet; its markup could not be captured for this release (see [ROADMAP.md](ROADMAP.md)).
- Built-in selectors break when a shop changes its markup. Use **Report a problem** in the popup.
- Generic mode is heuristic; bespoke markup can still be missed.
- Provider rates update daily; the one-hour cache is a refresh cadence, not a live feed.
- Chrome/Edge 105+ only.

---

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Ideas we have not scheduled yet are in [ROADMAP.md](ROADMAP.md).

---

## License

MIT — see [LICENSE](LICENSE). The bundled font (Inter) is under the SIL Open Font License 1.1.
