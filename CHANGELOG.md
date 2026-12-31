# Changelog

All notable changes to Convertili are documented here. The project follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- A **3D glass ring** shows how long the exchange rates stay fresh: around the
  refresh button in the popup, and with their age on the welcome page.

### Changed

- **New look**: white, mist blue and charcoal, with a sky at the top of the
  welcome page and a dark band for the shortcut. The red logo stays. See
  `DESIGN.md`.
- Controls have depth: buttons are raised and sink when pressed, the switch has
  a glass knob, and choices rise out of a groove. Rate tiles are raised too,
  accent colours and status marks are glass beads, currency signs and shop icons
  sit on lenses, and the shortcut has sculpted keys.
- The popup groups its settings in raised white cards. The welcome page's cards
  are slabs of mist glass that lean a little towards a mouse. They stay still
  for touch and for people who reduce motion.
- Status marks use colour again, always next to words: green for active, amber
  for a warning.
- Accent colours match the new palette. Your choice is kept.
- Conversions on shop pages take the new colours, with the same size and
  position.

## [2.3.0] — 2026-12-31

### Added

- **Accent colour** setting in the popup: graphite (the default), blue, green,
  purple, pink or orange for conversions, the switch and the main button. Open
  tabs change right away.
- The popup and welcome page follow the light or dark system setting. They
  were always dark.
- Solid surfaces for people who reduce transparency, and forced-colours support
  on the popup and welcome page.
- Larger controls in the popup and on the welcome page when a touch screen is
  used.

### Changed

- **New look**: black, white and grey, with solid paper for what is read and
  glass only for the welcome page's floating top bar and the popup's toast. The
  red logo stays. See `DESIGN.md`.
- Conversions on shop pages are grey instead of green, with the same size and
  position. The floating panel matches them.
- Status shows as a filled dot, a hollow dot or a triangle next to the words,
  instead of green and yellow. Red is for errors only. The toolbar badge is
  grey.
- Amounts use the system font with tabular figures. The Geist Mono font is no
  longer bundled.
- Conversions fade in without moving.

### Fixed

- **Akakce search results**: conversions pushed the price up over the brand
  line ("Yetkili Satıcılı"), rating or title. The hidden copy of the lowest
  price no longer takes up room, and a row with no line to spare shows its
  conversions under the shop buttons without moving anything.
- **Akakce home page**: cards with a shipping or unit price line lost that line
  below the card. Their conversion now sits on the picture, above the title.
- The welcome page no longer scrolls sideways.
- The welcome page jumps instead of gliding between sections when reduced
  motion is on.
- The popup's currency search and the welcome page's converter show when they
  have keyboard focus.

## [2.2.1] — 2026-12-23

### Added

- The popup says when a page has no lira prices, instead of only "Active".
- After an update, open tabs of "Always convert" sites switch to the new
  version without a reload.

### Changed

- Yen, won and other currencies without minor units are shown without
  decimals.

### Fixed

- **Wrong amounts next to discount badges**: "%20 1.299 TL" was read as
  201,299 TL. The badge is now ignored, and digits that run into each other
  ("1.499,001.299,00 TL", "2 1.299 TL") are rejected instead of merged.
- **Crossed-out prices on other shops** were converted, sometimes instead of
  the current price. `<del>`, `<s>`, `<strike>` and line-through styles are now
  left out.
- English text such as "Try 30 days free" is no longer read as 30 lira.
- Pages that animate constantly (carousels, marquees) no longer hold up
  conversions for newly loaded prices.
- A dismissed product-price panel stays closed when the rates refresh.
- The popup's currency list keeps keyboard focus after each choice, and
  removing a currency moves focus to the next one.
- A card fee typed just before closing the popup is saved.
- Structured prices printed with four decimals ("899.0000") are read.
- Rates saved while the computer's clock was ahead are refreshed again.
- "1 sites" now reads "1 site".

## [2.2.0] — 2026-12-23

### Added

- **New logo**: a red app tile with a geometric Lira sign, drawn
  in SVG (`src/icons/logo.svg`, `logo-small.svg`) and rendered to the toolbar
  and store PNGs by `npm run icons`. It replaces the text ₺ in the popup,
  welcome page and README, and is the extension pages' favicon.
- **Hepsiburada and N11** support: search results, listings, deals and product
  pages, built from live markup and checked for layout shifts.
- **Always convert a site**: a per-site checkbox in the popup asks Chrome for
  access to that one site and registers the converter there. The popup lists
  remembered sites so they can be removed. Uses optional host permissions;
  nothing is granted at install.
- **Right-click to convert**: "Convert “…” with Convertili" for selected text,
  shown in a floating panel on the page (`contextMenus`).
- **Any currency**: choose up to six of the 150+ currencies the provider
  publishes, with a searchable picker. Names and symbols come from `Intl`.
- **Card fee markup**: a 0–10% fee added to every conversion, named in each
  conversion's tooltip, accessible label and the product panel.
- **Fallback rate provider**: the open-source currency-api on jsDelivr is used
  only when open.er-api.com fails. It needs no new permission.
- **Structured and text prices on generic pages**: Open Graph and microdata
  product prices join JSON-LD, and a text scan finds TL amounts when no known
  price element converts.
- **Provider publish time**: the popup shows when the provider published the
  rates; when Convertili fetched them is in the tooltip. Stale if either is
  too old.
- **Dark-page conversions**: chips and the panel switch to the dark theme on
  dark pages.
- **Welcome page**: a landing page opened on install, with a
  working converter "launcher", a feature grid, live keycaps and a shop grid.
- **Report a problem**: copies a content-free report (the page address without
  its query string) and opens a GitHub issue template.
- **Rate provider credit**: the popup and welcome page link to the provider
  whose rates are shown, as its free plan requires.
- **Store images**: `npm run store-images` renders the Chrome Web Store
  screenshots and promo tile from the real extension on a demo shop.
- **Localized store listing**: `_locales/` is generated from the extension's
  own dictionaries; the build fails if a store string is missing or too long.
- **Design system**: `tokens.css` (primitives, scales, semantic colours, themes),
  `components.css` and bundled Inter and Geist Mono fonts. `DESIGN.md`
  documents it, and `test/design-tokens.test.js` enforces token-only CSS and
  WCAG AA contrast.
- **Tooling**: `npm run typecheck` (TypeScript over JSDoc); Playwright
  end-to-end tests that load `dist/` in Chromium and reproduce each shop's
  layout traps; a tag-based release workflow that builds, tests, publishes a
  GitHub release and can submit to the Chrome Web Store.

### Changed

- **Redesign** of the popup and welcome page: near-black
  canvas, hairline borders with inset highlights, physical keycaps, Geist Mono
  numbers, a light-grey primary button, and glass toasts and navigation. The
  extension's own pages are now always dark.
- Settings schema version 5 adds the card fee and accepts any real ISO
  currency (up to six), kept in selection order because compact cards lead
  with the first.
- Linked conversions measure only slots near the viewport
  (`IntersectionObserver`), so long listings scroll more smoothly.
- The build bundles stylesheets and fonts with esbuild, and CI fails if the
  committed `dist/` is stale.
- Tokens are scoped to `.convertili-ui` instead of `:root`; every injected
  root carries that class, which also lets the runtime recognise its own UI.
- Popup markup uses BEM names, `data-tone` status colours and native-input
  `:has(:checked)` selection.
- Runtime message types, URLs, limits and legacy keys are shared constants;
  `createElement` and `localizeDocument` build and translate DOM.
- Remove per-site switches; the global toggle controls all built-in sites.
  Settings schema version 4 retires old site preferences on upgrade.
- Put Quick convert first, followed by Exchange rates, Currencies and Display.
- Keep reference exchange rates (EUR, USD, TND and TND cross rates) visible
  independently of the selected currencies.
- Upgrade development dependencies (`eslint` 10, `@eslint/js` 10, `archiver` 8,
  `esbuild` 0.28, `globals` 17, `jsdom` 31) and require Node.js `>=22.22.2`.

### Fixed

- **Extension errors after switching builds**: this release needs permissions
  that 2.1.0 did not have, but still carried the same version number. Chrome
  reuses a cached service worker while the version is unchanged, and the new
  worker under the old manifest fails with "Service worker registration
  failed. Status code: 15" and "Cannot read properties of undefined (reading
  'onClicked')". The version is now 2.2.0.
- **Doubled conversions after an update**: a tab that was open while the
  extension updated or reloaded kept its old script, so converting it again
  showed every price twice. The new script now replaces the old one.
- On generic pages, a price that is itself a link or button no longer appears
  and disappears on alternate scans.
- Amounts in another currency ("$100", "100 EUR") are no longer converted as
  if they were lira, in right-click conversions and the popup's quick convert.
- Overlapping site-access updates no longer fail with "Duplicate script ID".
- Built-in shops are not converted a second time by the generic script when
  the extension has access to every site.
- Expected situations, such as a right-click on a page Chrome protects, no
  longer show up under **Errors** on `chrome://extensions`.
- **Trendyol search and category cards** were not converted after Trendyol's
  2026 redesign; they are again, with selectors for the new `data-testid`
  markup.
- On Hepsiburada listings the conversion sits above the fixed-height price box
  instead of inside it, where it squeezed the final price out of view.
- Conversions no longer stretch to the full width of a host's flex column or
  grid cell.
- Keep conversions in Akakçe merchant price areas and Trendyol favorite cards
  without adding buttons to the sites' grids or nesting buttons inside links.
  Copy buttons follow scrolling and layout changes.
- Convert Trendyol's effective basket price instead of its crossed-out price.
- Ignore Akakçe offer-count metadata when reading product prices.
- Remove stale conversions when their source price disappears or becomes
  invalid, including prices matched by descendant selectors.
- Fix unit-price filtering for `m²`, `TRY / ...` unit prices and Turkish
  inflected installment terms, plus Unicode-aware currency token boundaries.
- Support nested `Offer.priceSpecification` and `AggregateOffer.offers` in the
  JSON-LD parser, and let the panel reappear after an SPA navigates to a
  different product.
- A forced rate refresh during an unforced cache hit still fetches.
- Skip redundant re-renders when identical settings or rates are applied.
- **Convert this page** can activate already-open tabs on supported sites.
- Text colours meet WCAG AA in every theme (light accent buttons were 3.3:1).
- A failed rate refresh no longer claims to show last good rates it does not
  have.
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
