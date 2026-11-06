# Chrome Web Store submission checklist

## Listing

**Name:** Convertili — Turkish Lira Converter

**Short description (≤132 chars):**
Convert Turkish Lira prices to EUR, USD and TND on Trendyol, Akakce, Sahibinden and other selected pages.

**Category:** Productivity

**Language:** English (UI localized to English, Turkish, French and Arabic)

**Website:** https://github.com/zolixar/convertili

**Privacy policy:** link to the repository's `PRIVACY.md` (or publish it as a web page).

## Detailed description

Convertili turns Turkish Lira prices into currencies you actually use.

- Automatic conversions on Trendyol, Akakce and Sahibinden.
- On any other shop, click **Convert this page** to run generic price detection on that page.
- JSON-LD Product fallback for pages without a recognizable price element.
- EUR, USD and TND.
- Click-to-copy conversions with keyboard and screen-reader support.
- Compact or full product-card display.
- Localized UI (EN/TR/FR/AR) with RTL Arabic support.
- Light and dark themes.
- Rates from the free open.er-api.com v6 endpoint, cached for an hour with last-known-good behavior.

No analytics, no tracking and no page-content upload.

## Permission justifications

| Permission | Justification |
|---|---|
| `storage` | Save preferences and cache exchange rates locally. |
| `alarms` | Refresh exchange rates periodically in the background. |
| `activeTab` | Access the active tab only when the user opens the popup or clicks **Convert this page**, to check status and run generic conversion. |
| `scripting` | Inject the generic converter and stylesheet into the current tab after an explicit user click. It is never injected automatically. |
| `https://open.er-api.com/*` | Fetch exchange rates from the service worker. |
| Content-script matches for Trendyol, Akakce and Sahibinden | Automatic price detection on the built-in sites. |

There are no broad host permissions, no `tabs` permission, no remote code and no data collection.

## Privacy practices answers

- Does the item collect personally identifiable information? **No.**
- Does it collect health, financial, authentication, personal communications, location or web history data? **No.**
- Does it use remote code? **No.**
- Does it sell or transfer user data? **No.**
- Does it use or transfer data for purposes unrelated to the item's single purpose? **No.**
- Does it use or transfer data to determine creditworthiness or for lending? **No.**
- Is a privacy policy provided? **Yes — `PRIVACY.md`.**
- Rate provider request: the service worker contacts `open.er-api.com` to obtain exchange rates. The provider can see the user's IP address and request metadata; no page URL or page content is included.

## Suggested screenshots

1. Popup with currencies, display mode, rates and quick converter.
2. Trendyol product card with a compact conversion.
3. Product detail page with full conversions.
4. Generic page after **Convert this page**.
5. JSON-LD fallback panel.
6. Arabic RTL popup (optional, demonstrates localization).

## Release checklist

- [ ] Bump `package.json` (single source of truth).
- [ ] Update `CHANGELOG.md` and `README.md`.
- [ ] Run `npm ci`.
- [ ] Run `npm run check`.
- [ ] Run `npm run build` and smoke-test `dist/`.
- [ ] Run `npm run package` and upload `release/convertili-<version>.zip`.
- [ ] Verify the manifest version, description length and permissions in the zip.
- [ ] Confirm the store listing, privacy policy URL and permission justifications are current.
- [ ] Test installation from a clean Chrome profile and on all four conversion paths (Trendyol, Akakce, Sahibinden, generic).
