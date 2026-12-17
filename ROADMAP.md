# Roadmap

Ideas we want to keep but haven't scheduled yet. Move an item into
`CHANGELOG.md` once it ships.

## Shops

### Amazon.com.tr

A large Turkish shop we don't support yet. Its pages could not be captured
for the December 2026 release, so there are no verified selectors or layout
checks. To add it, follow "Adding or fixing a shop" in `CONTRIBUTING.md`:
capture real search and product markup, write fixtures, and check the live
page for layout shifts before shipping. Amazon's price markup typically puts
the full price in a visually hidden `.a-offscreen` span next to visible
whole/fraction parts, so `priceText` may need a site rule.

### Live checks still to do

- **Sahibinden**: re-check the live listing, search and favourites pages
  after the design-system changes (chip padding and `width: fit-content`).
- **Generic text scan**: try it on a few independent Turkish shops to tune
  `MAX_PRICE_TEXT` and the skip rules against false positives such as
  free-shipping thresholds.
- **N11 other-seller carousel**: those offers are not converted because
  conversions reflow its fixed-height cards; a chip anchor outside the card
  could make them safe.

## Features

### Popup shortcut for quick convert

Open the popup with the amount field focused through a second keyboard
command, for quick lookups without the mouse.

### Per-currency rounding

Some currencies (JPY, KRW) read better without decimals. `formatMoney` could
take the currency's own minor units from `Intl.NumberFormat`.

## Housekeeping

- **Stop committing `dist/`.** The release workflow builds the zip from
  source, so `dist/` is only needed for "load unpacked" without Node. If we
  stop committing it, remove the CI freshness check and update the README
  install steps.
