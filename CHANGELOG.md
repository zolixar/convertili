# Changelog

Notable changes to Convertili. Versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [2.4.0] — 2026-12-31

### Added

- A **3D glass ring** shows how long the exchange rates stay fresh: around the
  refresh button in the popup, and with their age on the welcome page.

### Changed

- **New look**: white, mist blue and charcoal, with raised buttons and cards, a
  glass switch, glass beads for colours and status, and sculpted shortcut keys.
  The red logo stays.
- The popup groups its settings in white cards.
- The welcome page has a sky at the top and a dark band for the shortcut. Its
  cards lean a little towards a mouse, but not on touch screens or with reduced
  motion.
- Status marks use colour again, always next to words: green for active, amber
  for a warning.
- Accent colours match the new palette. Your choice is kept.
- Conversions on shop pages have new colours, with the same size and position.

### Fixed

- **Akakce search**: a second conversion could show under the title with no
  price beside it. A conversion now hides whenever its price is hidden.
- **Akakce lists**: cards with a unit price keep that line inside the card. Their
  conversion sits on the picture, as on the home page.

## [2.3.0] — 2026-12-31

### Added

- **Accent colour** setting: graphite, blue, green, purple, pink or orange.
- The popup and welcome page follow the light or dark system setting.
- Support for reduced transparency and forced colours, and larger controls on
  touch screens.

### Changed

- New black, white and grey look. Conversions are grey instead of green, with
  the same size and position.
- Amounts use the system font. Geist Mono is no longer bundled.

### Fixed

- **Akakce search**: conversions no longer push the price over the brand line,
  rating or title.
- **Akakce home page**: cards with a shipping or unit price line keep it. Their
  conversion sits on the picture.
- The welcome page no longer scrolls sideways, and respects reduced motion.
- The popup's search and the welcome page's converter show keyboard focus.

## [2.2.1] — 2026-12-23

### Added

- The popup says when a page has no lira prices.
- After an update, open "Always convert" tabs switch to the new version without
  a reload.

### Changed

- Yen, won and other currencies without minor units show no decimals.

### Fixed

- **Wrong amounts next to discount badges**: "%20 1.299 TL" was read as
  201,299 TL. Digits that run into each other are now rejected.
- **Crossed-out prices** on other shops are no longer converted.
- "Try 30 days free" is no longer read as 30 lira.
- Pages with constant animation no longer hold up new conversions.
- A dismissed product panel stays closed when the rates refresh.
- The currency list keeps keyboard focus, and a card fee typed just before
  closing the popup is saved.
- Prices printed with four decimals ("899.0000") are read, and rates saved while
  the computer's clock was ahead are refreshed.

## [2.2.0] — 2026-12-23

### Added

- **Hepsiburada and N11** support.
- **Always convert** a site you choose, with access to that one site only.
- **Right-click** a selected amount to convert it.
- **150+ currencies**, up to six at a time, with a searchable list.
- **Card fee** of 0 to 10% added to every conversion.
- A second rate provider for when the first fails, a link to the provider in
  use, and the time the rates were published.
- Prices from Open Graph, microdata and page text on other shops.
- Dark conversions on dark pages.
- A welcome page, a new logo, **Report a problem**, and a store listing in four
  languages.
- End-to-end tests, type checks, a design system and an automated release.

### Changed

- New look for the popup and welcome page.
- One switch controls all built-in shops, instead of one switch per shop.
- Long listings scroll more smoothly.
- Development needs Node.js 22.22.2 or later.

### Fixed

- Extension errors after switching builds, and doubled conversions after an
  update.
- Trendyol cards after its 2026 redesign, and its effective basket price.
- Hepsiburada listings, where a conversion could push the price out of view.
- Amounts in other currencies are no longer read as lira.
- Conversions no longer stretch in a shop's columns, or stay after their price
  is gone.
- Text meets WCAG AA contrast in every theme.

## [2.1.0] — 2026-11-04

- **Convert this page** on shops outside the built-in list.
- A panel for product prices that a page only declares as JSON-LD.
- English, Turkish, French and Arabic.
- A setting to show one currency or all of them on product cards.

## [2.0.1] — 2026-11-04

- Rates come from the free `open.er-api.com` v6 endpoint, fetched in the
  background and cached for an hour. Hardcoded rates are gone: without rates,
  no conversion is shown.
- Fixed duplicate and stale conversions, the on/off switch, prices such as
  "₺1.234,50" and "1.29", and keyboard and screen-reader support.
- Added a quick converter, more currencies, and light and dark themes to the
  popup.
- New build, linting, tests and CI.

## [2.0.0] — 2025-12-30

- Rewrote the content script as one simple scan.

## [1.1.1] — 2025-11-17

- Fewer duplicate conversions on Trendyol product pages. Added basket and order
  prices.

## [1.1.0] — 2024-10-31

- Faster scanning and copy feedback.

## [1.0.0] — 2024-09-13

- First release: Trendyol, Akakce and Sahibinden, with EUR, USD and TND.
