# Changelog

All notable changes to Convertili are documented here. The project follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- **Design system**: `src/styles/tokens.css` defines palette primitives,
  spacing, type, shape, elevation, motion and stacking scales, and semantic
  colours with light, dark and high-contrast themes. The popup and the
  injected chips and panel share it; `DESIGN.md` documents it.
- `test/design-tokens.test.js` rejects raw colours, undefined or primitive
  tokens and off-scale spacing in component CSS, and checks WCAG AA text
  contrast in light and dark themes.

### Changed

- The build bundles stylesheets with esbuild, so tokens are inlined into
  `popup.css` and `styles.css`.
- Tokens are scoped to `.convertili-ui` instead of `:root`. Every injected root
  element carries that class, which also lets the content runtime recognise
  its own UI through one selector.
- Popup markup uses BEM component names, `data-tone` status colours and
  native-input `:has(:checked)` selection, so JavaScript no longer toggles
  selection classes. Reference-rate tiles lay out for any number of currencies.
- Runtime message types, currency symbols, cross rates, the alarm period and
  legacy sync keys moved to shared constants. A `createElement` helper builds
  popup and panel DOM.

- Limit conversion currencies to EUR, USD and TND, including saved preferences,
  bundled translations and newly cached rates.
- Remove per-site switches; the global toggle controls all built-in sites.
  Settings schema version 4 retires old site preferences on upgrade.
- Put Quick convert first, followed by Exchange rates, Currencies and Display.
- Keep reference exchange rates visible independently of selected conversion
  currencies, including EUR → TRY and EUR → TND.
- Upgrade development dependencies to their latest major releases (`eslint` 10,
  `@eslint/js` 10, `archiver` 8, `esbuild` 0.28, `globals` 17, `jsdom` 31) and
  update the Node.js requirement to `>=22.22.2` (Node 24 in CI).

### Fixed

- Keep conversions in Akakçe merchant price areas and Trendyol favorite cards
  without adding buttons to the sites' merchant/card grids or nesting buttons
  inside product links. Copy buttons follow scrolling and layout changes.
- Convert Trendyol's effective basket price instead of its crossed-out price.
- Ignore Akakçe offer-count metadata when reading product prices, including
  favorites without loaded merchant offers.
- Remove stale conversions when their source price disappears or becomes invalid,
  including prices matched by descendant selectors when detached from their parent.
- Fix unit-price filtering for `m²` (`TL / m²`), `TRY / ...` unit prices, and
  Turkish inflected installment terms (`taksitli`, `peşinat`, `vadeli`), plus
  Unicode-aware currency token boundaries (`TL1.234,50`).
- Support nested `Offer.priceSpecification` and `AggregateOffer.offers` in the
  JSON-LD product price parser, and allow the fallback panel to reappear if a
  SPA navigates to a different product after dismissal.
- Ensure a forced rate refresh (`rates:refresh`) initiated while an unforced
  cache hit (`rates:ensure`) is in flight still performs a fresh network fetch.
- Skip redundant full-DOM re-renders when identical settings or exchange rates
  are applied consecutively.
- Allow **Convert this page** in the popup to activate already-open tabs on
  supported sites where the content script had not been injected yet.
- Raise light-theme contrast to WCAG AA: the accent green (white text on
  buttons and copied chips was 3.3:1) and subtle text on surfaces.
- A failed rate refresh no longer claims to show the last good rates when it
  returned none.
- The active-site halo in the popup footer is no longer clipped.

## [2.1.0] — 2026-11-04

### Added

- **On-demand generic page conversion**: the popup now offers
  **Convert this page** on sites outside the built-in list. The generic bundle
  is injected only after an explicit user click via `activeTab` + `scripting`,
  with its own conservative price selectors and a duplicate/skip-safe runtime.
- **JSON-LD product fallback**: when no DOM price matches, a `Product` offer in
  TRY from `application/ld+json` is shown in a dismissible, keyboard-accessible
  product-price panel with conversion and copy controls.
- **Full UI localization**: English, Turkish, French and Arabic dictionaries;
  Arabic switches the popup and fallback panel to RTL. Locale resolution follows
  Chrome's UI language, with localized number and relative-time formatting.
- **Product-card display mode**: a popup setting chooses between compact
  (first currency + count) and full (every selected currency) card output.
- Localized currency names, status messages, copy announcements and fallback
  panel controls.
- A generic site selector list, JSON-LD parser, fallback panel and locale test
  suites. Total automated tests: 65.

### Changed

- Settings schema version is now 3, adding `convertili_display_mode`.
- The content entry was split into a shared runtime used by both the built-in
  content script and the on-demand generic bundle.
- JSON-LD fallback is available on any product page where DOM conversion found
  nothing, not only generic pages.
- Popup controls, labels and toasts are generated from the active locale.
- README, permissions table, architecture tree and privacy disclosures now
  cover `scripting`, generic injection and localization.

## [2.0.1] — 2026-11-04

### Fixed

- **Duplicate conversions** on product cards with both a discounted and a
  crossed-out original price. Only the final selling price is converted, and a
  conversion is inserted once per price element.
- **Toggle behaviour**: disabling now removes existing conversions and
  disconnects the observer; enabling after a disabled start now installs the
  observer and converts new prices.
- **Stale conversions**: price elements are tracked with a text fingerprint, so
  price changes remove and re-render the old conversion.
- **Scan limit**: the fixed four-scan cap was removed. Dynamically inserted
  cards, infinite scroll and SPA text updates continue to be observed with a
  debounced scan.
- **Currency-prefixed prices** such as `₺1.234,50` and `TL 2.500` are now
  detected. Dot-decimal values such as `1.29` and `1234.56` no longer become
  129 and 123456.
- **Multi-price containers** are rejected instead of being concatenated into a
  meaningless number.
- **Rate fallback**: removed hardcoded 2024 rates. A failed refresh keeps the
  last-known-good cache; with no cache, no conversion is shown. This removes
  silently wrong conversions that were 40–50% off.
- **Cross rates** are derived from the stored TRY-per-unit rates instead of
  hardcoded `3.37`/`2.88` fallbacks.
- **Currency changes** update open tabs live and no longer reload the active
  tab. Other tabs are no longer left stale.
- **Popup refresh** no longer deletes the cache before attempting a fetch and
  never reports a false “using cached rates” message.
- **Minimum one currency** is enforced; the previous UI allowed selecting zero
  currencies and silently disabling all conversions.
- **Popup accessibility**: fixed the broken currency-group label, replaced the
  table markup with a definition list, added real headings and native controls,
  removed duplicate tab stops, and exposed the toggle as a switch.
- **Popup sizing**: content now scrolls within Chrome's 600px popup limit
  instead of being clipped by `overflow: hidden`.
- **Content accessibility**: conversions are native buttons with keyboard
  support and a live-region copy confirmation. They are inserted outside
  product links and use a light, high-contrast pill instead of hardcoded
  `#555` text that disappeared on dark pages.
- **Compact cards** no longer overflow: they show one currency plus a count,
  with the full list in the accessible name and tooltip.
- **Test suite** now imports the real parser/rate/settings modules and exercises
  the converter in jsdom. The previous Puppeteer tests could not run because
  they used `about:blank` and tried to redefine `location.hostname`.

### Changed

- Exchange rates now come from the free **v6** endpoint,
  `https://open.er-api.com/v6/latest/TRY`, fetched by the background service
  worker with a one-hour cache, a 10-second timeout, single-flight requests and
  a periodic `chrome.alarms` refresh.
- Added a provider timestamp alongside the local fetch timestamp; the cache is
  based on fetch time, not the provider's daily update time.
- Added GBP, SAR and AED, removed the three-currency cap, and added per-site
  switches.
- Added a quick TL → currency calculator to the popup, plus live site status,
  version and shortcut display.
- Added system light/dark themes, reduced-motion and increased-contrast
  handling.
- Reworked the popup into `src/popup/` with an external stylesheet, shared
  modules and no decorative mousemove/glare script.
- The build now bundles with esbuild from `src/`, injects the version from
  `package.json`, validates the generated manifest and can produce a release
  zip without manual manifest swapping.
- Added ESLint, a lockfile, `.editorconfig`, CI, PRIVACY.md and CONTRIBUTING.md.

### Removed

- The old `build.js` minifier and its manual `manifest.production.json` step.
- The duplicate rate-fetch implementation in the popup/content script.
- Hardcoded default rates and cross rates.
- Unused tooltip, spinner, activity indicator and warning markup/styles.
- The legacy test harness and the broken Puppeteer integration suite.

## [2.0.0] — 2025-12-30

### Changed

- Simplified `content.js` from roughly 2,800 lines to a single scanning
  implementation.
- Removed custom selector caching, the requestAnimationFrame batch queue,
  adaptive complexity profiling, IntersectionObserver lazy processing and the
  three separate logging wrappers.
- Consolidated scanning and duplicate checks into one `scan()` path.

### Fixed

- Removed orphaned code from the old price-parser test file.

## [1.1.1] — 2025-11-17

### Fixed

- Reduced duplicate conversions on Trendyol product pages by consolidating
  site-specific patterns.
- Added basket summary and past-order price selectors.

## [1.1.0] — 2024-10-31

### Added

- Initial performance work, copy feedback styling, site detection helpers and
  a Puppeteer test scaffold.

## [1.0.0] — 2024-09-13

- Initial release with Trendyol, Akakce and Sahibinden support, EUR/USD/TND
  conversion, click-to-copy and the glassmorphism popup.

## Build and testing

```bash
npm ci              # install exact dependencies
npm test            # 79 unit/dom tests
npm run lint        # ESLint
npm run build       # development build → dist/
npm run build:prod  # minified build → release/unpacked/
npm run package     # minified build + release/convertili-<version>.zip
```

`npm run build` is what you load as an unpacked extension. `npm run package`
is the shippable zip. The version is injected into `dist/manifest.json` from
`package.json`.
