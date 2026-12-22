# Chrome Web Store submission checklist

## Listing

**Name:** Convertili — Turkish Lira Converter

**Short description (≤132 chars):** generated from `manifest.description` in `src/shared/locales/*.js` and published in all four languages through `_locales/`. English:
Convert Turkish Lira prices to EUR, USD and TND on Trendyol, Hepsiburada, N11, Akakce, Sahibinden and shops you choose.

**Category:** Productivity

**Language:** English, Turkish, French and Arabic (name and description are localized through `_locales/`)

**Website:** https://github.com/zolixar/convertili

**Privacy policy:** https://github.com/zolixar/convertili/blob/main/PRIVACY.md

## Single purpose

Show Turkish Lira prices on web pages in the currencies the user chooses.

## Detailed description

The store shows plain text, so paste this block as it is.

```text
Convertili shows Turkish Lira prices in the currencies you actually use, right next to the original price.

AUTOMATIC ON
Trendyol, Hepsiburada, N11, Akakce and Sahibinden. Conversions appear next to the price and are placed to keep the product grid tidy.

ANY OTHER SHOP
• Convert a page with one click.
• Or tick "Always convert" for a shop you visit often. Chrome asks for access to that one site only.
• Select any amount, right-click it and convert it.

MADE FOR REAL SHOPPING
• Pick up to six of 160+ currencies.
• Add your bank's card fee to every conversion.
• Click a conversion to copy it.
• Quick converter in the popup.
• See when the rates were published. A second provider steps in if the first is down.

FOR EVERYONE
• English, Turkish, French and Arabic.
• Works with the keyboard and screen readers.
• Matches light and dark pages.

PRIVATE
No account, no ads, no analytics, no tracking. Prices are converted inside your browser, and page content is never sent anywhere.

Rates are daily reference rates by Exchange Rate API (https://www.exchangerate-api.com). Your bank's rate may differ.

Convertili is an independent project. It is not affiliated with or endorsed by the shops it supports.
```

## Permission justifications

| Permission | Justification |
|---|---|
| `storage` | Save preferences and cache exchange rates locally. |
| `alarms` | Refresh exchange rates periodically in the background. |
| `activeTab` | Access the active tab only when the user opens the popup, clicks **Convert this page**, or uses the context-menu item, to check status, convert the page or show the result. |
| `scripting` | Inject the converter after an explicit click, register it for sites the user chose to always convert, and show right-click results. |
| `contextMenus` | A **Convert "…" with Convertili** item for selected text. |
| `https://open.er-api.com/*` | Fetch exchange rates from the service worker. |
| Optional host permissions `https://*/*`, `http://*/*` | Requested at runtime for one site at a time when the user ticks **Always convert** on it, so that site converts on every visit. Never requested at install; removable from the popup. |
| Content-script matches for Trendyol, Hepsiburada, N11, Akakce and Sahibinden | Automatic price detection on the built-in shops. |

No broad host access is granted at install. There is no `tabs` permission, no remote code and no data collection.

## Privacy practices answers

- Does the item collect personally identifiable information? **No.**
- Does it collect health, financial, authentication, personal communications, location or web history data? **No.**
- Does it use remote code? **No.**
- Does it sell or transfer user data? **No.**
- Does it use or transfer data for purposes unrelated to the item's single purpose? **No.**
- Does it use or transfer data to determine creditworthiness or for lending? **No.**
- Is a privacy policy provided? **Yes — `PRIVACY.md`.**
- Rate provider requests: the service worker contacts `open.er-api.com`, and only if that fails the currency-api on `cdn.jsdelivr.net`, to obtain exchange rates. The provider can see the user's IP address and request metadata; no page URL or page content is included.

## Images

Made with `npm run store-images` from the real extension on a made-up shop. Upload them in this order:

| File | Size | Shows |
|---|---|---|
| `src/icons/icon128.png` | 128×128 | Store icon (required) |
| `store/1-shop-grid.png` | 1280×800 | Conversions in a product grid |
| `store/2-popup.png` | 1280×800 | The popup: quick convert, rates, currencies, card fee |
| `store/3-product-page.png` | 1280×800 | A product page with every currency |
| `store/4-right-click.png` | 1280×800 | A right-click conversion |
| `store/5-welcome.png` | 1280×800 | The welcome page and its converter |
| `store/promo-small.png` | 440×280 | Small promo tile (optional, but listings without it rank lower) |

## Release checklist

- [ ] **The GitHub repository is public.** The privacy policy, website, source and **Report a problem** links all point to it and return 404 while it is private. Check them in a private window.

Releases are automated by `.github/workflows/release.yml` (see `CONTRIBUTING.md` → Releasing).

- [ ] Bump `package.json` (single source of truth) and move the `CHANGELOG.md` entries under the new version.
- [ ] Rebuild and commit `dist/` (CI fails if it is stale).
- [ ] Push a `vX.Y.Z` tag. The workflow checks the tag, runs every test, attaches the zip to a GitHub release and, if the `CWS_*` secrets exist, submits it to the store.
- [ ] Confirm the store listing, privacy policy URL and permission justifications are current.
- [ ] Smoke-test a clean Chrome profile: a built-in shop, **Convert this page**, **Always convert**, and right-click.
- [ ] Update from the previous version with a shop tab open: no entries under **Errors** on `chrome://extensions`, and no doubled conversions.
