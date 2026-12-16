# Convertili

**A Chrome extension that turns Turkish Lira prices into the currencies you actually think in.**

Convertili converts TL prices on Trendyol, Akakce and Sahibinden automatically. On other shops, click **Convert this page** in the popup and it will use generic price detection and a product-schema fallback.

[![Version](https://img.shields.io/badge/version-2.1.0-blue.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-105%2B-4285F4.svg)](https://www.google.com/chrome/)

---

## Features

- **Automatic conversions** on Trendyol, Akakce and Sahibinden.
- **On-demand conversion on any other shop** through the popup, using generic price selectors. It runs only after an explicit click, never in the background.
- **JSON-LD product fallback**: if a product page has `Product` schema but no matching price element, a small dismissible panel shows the converted price.
- **Three currencies**: EUR, USD and TND. Pick any combination.
- **Click to copy** converted prices. Conversions are native buttons, so they are keyboard accessible.
- **Live updates**: changing currencies, display mode or the on/off toggle updates open tabs immediately. No reload.
- **Localized UI** in English, Turkish, French and Arabic, including RTL layout for Arabic. The language follows Chrome's UI language and number formatting follows it too.
- **Display mode**: compact product cards show the first currency plus a count; full mode shows every selected currency.
- **Reliable rate delivery**: the background service worker owns the rate request, caches it for an hour and never replaces a good cache with a failed fetch.
- **Clear freshness**: the popup shows when rates were last fetched and marks them stale after 24 hours.
- **Accessible by design**: native checkboxes and radios, a real switch, visible focus states, labelled groups, screen-reader copy confirmation, reduced-motion, high-contrast and forced-colours support. Text colours are tested against WCAG AA.
- **Light and dark themes** that follow the operating system preference, built on one token-based design system shared by the popup and the on-page UI. See [DESIGN.md](DESIGN.md).
- **Privacy first**: no analytics, no tracking, and no page content leaves the browser. The only network request is the exchange-rate fetch.

> Rates come from the free [open.er-api.com](https://open.er-api.com/) v6 endpoint. The provider publishes daily reference rates, so this is an indicative converter, not a trading or checkout rate.

---

## Supported sites

| Site | Coverage |
|---|---|
| **Trendyol** | Product cards, product detail, TY Plus pricing, basket and order summaries |
| **Akakce** | Product and merchant price listings |
| **Sahibinden** | Classified listings, search results and favourites |
| **Any other shop** | On-demand generic detection after clicking **Convert this page**, plus a JSON-LD product fallback |

Built-in support depends on the sites' HTML. If a site changes its markup, update the selectors in [`src/content/selectors.js`](src/content/selectors.js) and add a test fixture.

---

## Install from source

Requirements: Node.js 22.22.2+ (Node.js 24+ recommended) and Chrome 105+.

```bash
git clone https://github.com/zolixar/convertili.git
cd convertili
npm ci
npm run build
```

Then:

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder.
4. Visit Trendyol, Akakce or Sahibinden, or any other shop.

`npm run build` produces an unminified, debuggable build in `dist/`.

---

## Usage

1. Click the Convertili icon in the toolbar.
2. Choose currencies and the display mode. Conversion runs on all three built-in sites when enabled.
3. Open a supported product page and conversions appear next to usable TL prices.
4. On any other shop, click **Convert this page** in the popup. The page is converted until you navigate away; click the button again on the next page.
5. Click a conversion to copy it. A screen-reader status message confirms the copy.
6. Toggle conversion with `Alt+Shift+C`, or change the shortcut at `chrome://extensions/shortcuts`.

Compact product cards show the first selected currency plus the number of additional currencies. Hover or focus a conversion to see the full list, or set **Display** to **All** to show every currency.

### Generic pages and JSON-LD

The generic converter uses a conservative list of common price selectors and still requires a single TL amount. It is injected only from the popup using `activeTab` and `scripting`, so it never runs automatically on arbitrary websites.

If no generic element matches but the page exposes a `Product` JSON-LD offer in TRY, Convertili shows a small floating product-price panel. The panel can be copied or dismissed.

---

## Permissions

| Permission | Why it is needed |
|---|---|
| `storage` | Save preferences in `chrome.storage.sync` and cache rates in `chrome.storage.local` |
| `alarms` | Refresh rates periodically in the background |
| `activeTab` | Ask the active tab whether Convertili is available and inject the generic converter on that page |
| `scripting` | Inject the on-demand generic converter after the user clicks **Convert this page** |
| `https://open.er-api.com/*` | Fetch exchange rates from the service worker |
| Content-script matches for the three built-in sites | Detect and convert prices automatically on those sites |

There is no `tabs` permission, no broad host access, no page-content upload and no remote code. See [PRIVACY.md](PRIVACY.md) for details.

---

## How it works

```text
src/
├── manifest.json              # MV3 manifest (version injected at build time)
├── shared/
│   ├── constants.js           # storage keys, message types, currencies, sites, limits
│   ├── dom.js                 # createElement helper (textContent only)
│   ├── i18n.js                # locale resolution and message lookup
│   ├── locales/               # en, tr, fr, ar dictionaries
│   ├── json-ld.js             # Product JSON-LD fallback parser
│   ├── price-parser.js        # pure Turkish price parsing and filtering
│   ├── rates.js               # v6 payload validation, conversion, formatting
│   ├── settings.js            # settings schema, defaults and normalization
│   └── sites.js               # hostname → site detection
├── background/
│   ├── index.js               # alarms, commands, messages, install defaults
│   └── rate-service.js        # single-flight refresh, cache, last-known-good
├── content/
│   ├── index.js               # built-in content-script entry
│   ├── generic.js             # on-demand injection entry
│   ├── runtime.js             # shared lifecycle, observer and fallback wiring
│   ├── ui.js                  # UI_CLASS scope/marker and feedback timings
│   ├── converter.js           # idempotent conversion rendering and copy
│   ├── linked-conversions.js  # price slots and detached accessible copy buttons
│   ├── jsonld-panel.js        # floating JSON-LD fallback panel
│   └── selectors.js           # per-site and generic price selectors
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
└── styles/
    ├── tokens.css             # design tokens: palette, scales, semantic colours, themes
    └── content.css            # isolated styles for injected conversions and panel
```

Data flow:

1. The service worker fetches rates, validates the v6 payload and stores TRY-per-unit rates plus fetch/provider timestamps.
2. A content runtime reads settings and cached rates, renders conversions and listens for DOM, settings and rate changes.
3. The popup reads the same storage, writes settings, and asks the background to refresh rates when requested.
4. On an unsupported page, the popup injects `generic.js` and `styles.css` only after the user clicks **Convert this page**.
5. No content script talks to the rate provider directly. Message types (`rates:ensure`, `rates:refresh`, `site:status`) are defined once in `MESSAGES` in `constants.js`.

### Price handling

The parser accepts Turkish and international formats:

- `1.234,50 TL`, `29.999 TL`, `1.234.567,89 TL`
- `₺1.234,50`, `TL 2.500`, `TRY 999,90`, `2.500TL`
- `1.29 TL`, `1234.56 TL` (dot decimals)
- NBSP and narrow-NBSP thousand separators
- `49 999 TL`

It rejects containers with multiple amounts instead of concatenating them into a nonsense number. Installments, unit prices and dated text are filtered before rendering.

### Conversion lifecycle

- One conversion per innermost matching price element.
- A map tracks each price and its conversion. If the price changes or disappears, the old conversion is removed.
- Linked prices reserve space inside their price area. Their native copy buttons sit in a separate layer aligned with those slots, preserving merchant/card grids and avoiding buttons nested inside product links.
- Turning the extension off, changing currencies or changing display mode removes and re-renders conversions without reloading the page.
- The observer handles dynamically inserted cards, infinite scroll, text changes and SPA re-renders. There is no fixed scan-count limit.
- Scans are debounced and deferred while the tab is hidden.
- If no DOM price is found, a `Product` JSON-LD offer in TRY can provide the fallback price panel.

### Design system

Both stylesheets import [`src/styles/tokens.css`](src/styles/tokens.css), and the build bundles the tokens into each one. Components use semantic tokens such as `--cv-color-accent` and scales such as `--cv-space-100`, never raw values. Tokens are scoped to `.convertili-ui`, so injected UI never leaks variables into a host page. The popup follows the OS theme; injected UI stays light. A test enforces these rules and checks WCAG AA contrast. [DESIGN.md](DESIGN.md) documents every token and component and explains how to extend them.

### Localization

The UI follows Chrome's UI language. English, Turkish, French and Arabic dictionaries are included; Arabic switches the popup and injected panel to RTL. Number and relative-time formatting use the resolved locale.

---

## Development

```bash
npm ci              # install exact dependencies
npm test            # unit, jsdom DOM and design-token tests
npm run lint        # ESLint
npm run check       # lint + tests
npm run build       # development build → dist/ (JS and CSS bundled by esbuild)
npm run build:prod  # minified build → release/unpacked/
npm run package     # minified build + release/convertili-<version>.zip
npm run stats       # source line counts
```

### Tests

- [`test/price-parser.test.js`](test/price-parser.test.js) covers Turkish and international price formats, multi-price rejection, filtering and manual input.
- [`test/rates.test.js`](test/rates.test.js) covers v6 payload validation, conversion, cross rates, staleness and localized formatting.
- [`test/settings.test.js`](test/settings.test.js) covers settings normalization, display mode and migration-safe defaults.
- [`test/rate-service.test.js`](test/rate-service.test.js) covers cache hits, force refresh, single-flight requests, storage failures and last-known-good behavior.
- [`test/converter.test.js`](test/converter.test.js) covers duplicate prevention, nested selectors, prefix prices, stale text updates, disable/enable, compact/full display, generic selectors, Turkish/Arabic output, link safety, copy feedback and site detection.
- [`test/content-runtime.test.js`](test/content-runtime.test.js) checks layout-change observation, avoiding observer loops and cleanup when the last product disappears.
- [`test/popup.test.js`](test/popup.test.js) checks section order, supported currencies, reference rates, quick conversion, refresh-failure messages and upgrades from older settings.
- [`test/design-tokens.test.js`](test/design-tokens.test.js) checks that stylesheets use only defined tokens with no raw colours or off-scale values, and that text colour pairs meet WCAG AA in light and dark themes.
- [`test/i18n.test.js`](test/i18n.test.js) verifies locale resolution, interpolation, RTL and key parity across all four dictionaries.
- [`test/json-ld.test.js`](test/json-ld.test.js) verifies Product/Offer extraction, `@graph`, offers arrays, currency safety and malformed scripts.
- [`test/jsonld-panel.test.js`](test/jsonld-panel.test.js) verifies the fallback panel, close control, copy feedback and RTL rendering.

CI runs lint, tests, build and packaging on every push and pull request. Store submission notes and permission justifications live in [STORE.md](STORE.md).

### Adding a site

1. Add the site to `SITES` in [`src/shared/constants.js`](src/shared/constants.js).
2. Add its URL pattern to [`src/manifest.json`](src/manifest.json).
3. Add selectors in [`src/content/selectors.js`](src/content/selectors.js).
4. Add a jsdom fixture to [`test/converter.test.js`](test/converter.test.js).

### Changing the design

Edit tokens in [`src/styles/tokens.css`](src/styles/tokens.css), not component colours or sizes, then run `npm test`. See [DESIGN.md](DESIGN.md) for adding components, tokens and injected elements.

### Adding a locale

1. Copy [`src/shared/locales/en.js`](src/shared/locales/en.js) and translate every key.
2. Register it in [`src/shared/i18n.js`](src/shared/i18n.js).
3. Run `npm test`; the locale-parity test catches missing keys.
4. If the language is RTL, set it in the `rtl` check in `createTranslator`.

### Rate provider

The service worker fetches `https://open.er-api.com/v6/latest/TRY`. It validates `result`, `base_code` and `rates`, converts each per-TRY value into “TRY per unit”, and stores:

- `convertili_rates`
- `convertili_rates_updated_at` (when this extension fetched them)
- `convertili_rates_provider_updated_at` (when the provider last updated them)
- `convertili_rates_source`

A failure keeps the last-known-good cache. There is no hardcoded fallback rate; if no rates exist, no conversions are rendered and the popup says rates are unavailable.

---

## Known limitations

- Generic mode uses heuristics and common selectors; bespoke markup can still be missed. The JSON-LD fallback helps only when a `Product` offer in TRY is present.
- Built-in selectors can break when a site changes its markup. Report broken selectors with the page URL and the relevant element.
- Generic conversion is per page: a full navigation requires clicking **Convert this page** again.
- Provider rates update daily; the one-hour cache is a refresh cadence, not a live feed.
- Chrome/Edge 105+ only. Firefox would need a separate MV3 build and browser API polyfill.
- The popup is intentionally compact; larger currency sets make it scroll.

---

## Contributing

Issues and pull requests are welcome. Please run `npm run check` and `npm run build` before opening a pull request, and add a regression test for any parsing, rendering, localization or fallback change.

---

## License

MIT — see [LICENSE](LICENSE).
