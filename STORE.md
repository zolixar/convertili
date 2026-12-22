# Chrome Web Store submission checklist

## Listing

**Name:** Convertili — Turkish Lira Converter

**Short description (≤132 chars):** generated from `manifest.description` in `src/shared/locales/*.js` and published in all four languages through `_locales/`. English:
Convert Turkish Lira prices to EUR, USD and TND on Trendyol, Hepsiburada, N11, Akakce, Sahibinden and shops you choose.

**Category:** Productivity

**Language:** English, Turkish, French and Arabic (name and description are localized through `_locales/`)

**Website:** https://github.com/zolixar/convertili

**Privacy policy:** link to the repository's `PRIVACY.md` (or publish it as a web page).

## Detailed description

Convertili turns Turkish Lira prices into currencies you actually use.

- Automatic conversions on Trendyol, Hepsiburada, N11, Akakce and Sahibinden, placed without breaking product grids.
- On any other shop: **Convert this page** once, or **Always convert** that site (Chrome asks for access to that one site).
- Right-click any selected amount to convert it.
- Any of 160+ currencies, up to six at a time, with a searchable list.
- Optional card fee markup, so conversions show what you actually pay.
- Click-to-copy conversions with keyboard and screen-reader support.
- Product prices from JSON-LD, Open Graph or microdata on generic pages.
- Shows when the provider published the rates; falls back to a second provider if the first is down.
- Localized in English, Turkish, French and Arabic (right-to-left).
- A dark, Raycast-inspired popup; conversions match light and dark shop pages.

No analytics, no tracking and no page-content upload.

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

## Suggested screenshots

1. The dark popup with currencies, card fee, rates and quick converter.
2. A Trendyol or Hepsiburada result grid with compact conversions.
3. A product page with full conversions.
4. The welcome page hero with the launcher.
5. A right-click conversion panel.
6. The Arabic RTL popup (optional, demonstrates localization).

## Release checklist

Releases are automated by `.github/workflows/release.yml` (see `CONTRIBUTING.md` → Releasing).

- [ ] Bump `package.json` (single source of truth) and move the `CHANGELOG.md` entries under the new version.
- [ ] Rebuild and commit `dist/` (CI fails if it is stale).
- [ ] Push a `vX.Y.Z` tag. The workflow checks the tag, runs every test, attaches the zip to a GitHub release and, if the `CWS_*` secrets exist, submits it to the store.
- [ ] Confirm the store listing, privacy policy URL and permission justifications are current.
- [ ] Smoke-test a clean Chrome profile: a built-in shop, **Convert this page**, **Always convert**, and right-click.
- [ ] Update from the previous version with a shop tab open: no entries under **Errors** on `chrome://extensions`, and no doubled conversions.
