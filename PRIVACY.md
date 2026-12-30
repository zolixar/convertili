# Privacy

Convertili is built to do one job without collecting personal data.

## What is stored

- **Preferences** are stored in `chrome.storage.sync`: whether conversion is enabled, the selected currencies, the card fee percentage, the product-card display mode and the accent colour. Chrome may sync these values between the user's signed-in browsers; that is a Chrome feature, not a Convertili server.
- **Exchange rates** are cached in `chrome.storage.local` with the time they were fetched, the time the provider published them, and the provider's name.
- **"Always convert" sites** are not stored by Convertili at all: they are Chrome site permissions the user granted, visible and removable in the popup and at `chrome://extensions`.

Convertili has no backend, account system, analytics, crash reporting, advertising or tracking pixels. Translations and fonts are bundled with the extension and make no request.

## Network requests

The extension fetches exchange rates, and nothing else, from its background service worker:

```text
https://open.er-api.com/v6/latest/TRY
```

Only if that request fails, it asks the fallback provider:

```text
https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json
```

As with any HTTP request, the provider can see the user's IP address and request metadata. No page URL, page content, selected text, preference or browsing history is included. Content scripts never contact a provider.

The providers' terms: [open.er-api.com](https://open.er-api.com/) / [exchangerate-api.com](https://www.exchangerate-api.com/), and [currency-api](https://github.com/fawazahmed0/exchange-api) served by [jsDelivr](https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net).

## Page access

- Content scripts run automatically on Trendyol, Hepsiburada, N11, Akakce and Sahibinden to find TL prices and insert conversion buttons.
- On any other page, the generic converter runs only after the user clicks **Convert this page** (a temporary `activeTab` grant for that page), or on a site where the user ticked **Always convert**. Ticking it asks Chrome for access to **that one site**; nothing broader is requested, and unticking it removes the access.
- **Right-click → Convert "…" with Convertili** reads only the selected text of that click (Chrome passes it to the extension), and shows the result on that page.
- A page's own product data (JSON-LD, Open Graph tags, microdata) and visible text can be read on those pages to find a price.

In every case, prices are processed locally in the browser and never transmitted.

## Clipboard

Converted prices are written to the clipboard only when the user activates a conversion or a copy button. **Report a problem** copies a short report the user can paste into a GitHub issue: the extension version, the page address **without its query string or fragment**, the site, the number of prices found and converted, the user's settings and the rate dates. It contains no page content and is not sent anywhere by Convertili. The clipboard is never read.

## Permissions

- `storage` — save preferences and the rate cache.
- `alarms` — refresh rates periodically.
- `activeTab` — check the current tab, run the generic converter after a click, and show a right-click result.
- `scripting` — inject the converter and its stylesheet after a click, register it for sites the user chose to always convert, and show right-click results.
- `contextMenus` — the **Convert "…" with Convertili** menu item.
- Host permission for `open.er-api.com` — fetch rates. (The fallback provider allows cross-origin requests and needs no permission.)
- Optional host permissions (`https://*/*`, `http://*/*`) — requested for a single site only when the user ticks **Always convert** on it. None are granted at install.
- Content-script site matches — find and convert prices on the five built-in shops.

## Removing data

Uninstalling the extension removes its local storage and site permissions. Preferences stored by Chrome Sync can be cleared from Chrome's sync settings.

## Contact

Open an issue at [github.com/zolixar/convertili/issues](https://github.com/zolixar/convertili/issues).
